using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Cors;
using AIWorkoutNow.Api.Services;
using AIWorkoutNow.Api.Models;

namespace AIWorkoutNow.Api.Controllers;

[ApiController]
[EnableCors("AllowAll")]
[Route("")]
public class WorkoutController : ControllerBase
{
    private readonly IAIService _aiService;
    private readonly IDynamoDBService _dynamoService;
    private readonly ITokenService _tokenService;
    private readonly IConfigService _configService;
    private readonly IAmazonAffiliateService _affiliateService;

    public WorkoutController(
        IAIService aiService,
        IDynamoDBService dynamoService,
        ITokenService tokenService,
        IConfigService configService,
        IAmazonAffiliateService affiliateService)
    {
        _aiService = aiService;
        _dynamoService = dynamoService;
        _tokenService = tokenService;
        _configService = configService;
        _affiliateService = affiliateService;
    }

    [HttpPost("generate-workout")]
    [HttpOptions("generate-workout")]
    public async Task<IActionResult> GenerateWorkout([FromBody] GenerateWorkoutRequest? request = null)
    {
        // Handle OPTIONS preflight - explicitly set CORS headers (backup if middleware didn't catch it)
        if (Request.Method == "OPTIONS")
        {
            Response.Headers["Access-Control-Allow-Origin"] = "*";
            Response.Headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
            Response.Headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Requested-With";
            Response.Headers["Access-Control-Max-Age"] = "3600";
            Response.Headers["Access-Control-Expose-Headers"] = "*";
            return Ok(new { message = "OK" });
        }
        
        if (request == null)
        {
            return BadRequest(new { message = "Request body is required" });
        }
        
        try
        {
            Console.WriteLine($"[WorkoutController] Starting GenerateWorkout - DeviceId: {request.DeviceId}, IsFreeUser: {request.IsFreeUser}");
            
            var deviceId = request.DeviceId;
            var isFreeUser = request.IsFreeUser;

            // Check access: free tier (3 total), unlimited, or tokens
            // Check for active unlimited access first (shared across both branches)
            var activeUnlimitedPurchase = await _dynamoService.GetActiveUnlimitedPurchaseAsync(deviceId);
            
            if (isFreeUser)
            {
                Console.WriteLine("[WorkoutController] Checking free tier (3 total workouts)...");
                
                if (activeUnlimitedPurchase != null)
                {
                    Console.WriteLine("[WorkoutController] User has active unlimited access");
                    // User has unlimited, proceed
                }
                else
                {
                    // Check total free workouts (3 total, not daily)
                    var totalFreeWorkouts = await _dynamoService.GetTotalFreeWorkoutsAsync(deviceId);
                    Console.WriteLine($"[WorkoutController] Total free workouts used: {totalFreeWorkouts}");
                    
                    if (totalFreeWorkouts >= 3)
                    {
                        return BadRequest(new { 
                            message = "You've used your 3 free workouts. Unlock more AI workouts instantly!",
                            code = "FREE_TIER_EXHAUSTED"
                        });
                    }
                }
            }
            else
            {
                Console.WriteLine("[WorkoutController] Checking token balance...");
                // Check token balance for paid users
                var tokenBalance = await _tokenService.GetTokenBalanceAsync(deviceId);
                Console.WriteLine($"[WorkoutController] Token balance: {(tokenBalance != null ? tokenBalance.TokensRemaining.ToString() : "null")}");
                if (tokenBalance == null || tokenBalance.TokensRemaining <= 0)
                {
                    // Also check for unlimited access
                    if (activeUnlimitedPurchase == null)
                    {
                        return BadRequest(new { 
                            message = "Insufficient tokens. Please purchase a token pack.",
                            code = "INSUFFICIENT_TOKENS"
                        });
                    }
                }
            }

            // Generate workout using AI
            Console.WriteLine("[WorkoutController] Generating workout with AI...");
            var workout = await _aiService.GenerateWorkoutAsync(new WorkoutPreferences
            {
                FitnessLevel = request.FitnessLevel,
                WorkoutType = request.WorkoutType,
                Duration = request.Duration,
                Equipment = request.Equipment,
                Injuries = request.Injuries ?? new List<string>(),
                Goals = request.Goals ?? new List<string>(),
                Lang = string.IsNullOrWhiteSpace(request.Lang) ? "en" : request.Lang
            });
            Console.WriteLine("[WorkoutController] Workout generated successfully");

            // Process product recommendations from OpenAI (generate affiliate links)
            Console.WriteLine("[WorkoutController] Processing product recommendations...");
            if (workout.ProductRecommendations != null && workout.ProductRecommendations.Count > 0)
            {
                workout.ProductRecommendations = _affiliateService.ProcessProductRecommendations(
                    workout.ProductRecommendations,
                    request.WorkoutType
                );
                Console.WriteLine($"[WorkoutController] Processed {workout.ProductRecommendations.Count} product recommendations");
            }
            else
            {
                Console.WriteLine("[WorkoutController] No product recommendations from AI");
            }

            // Save workout
            Console.WriteLine("[WorkoutController] Saving workout to DynamoDB...");
            await _dynamoService.SaveWorkoutAsync(workout);
            Console.WriteLine("[WorkoutController] Workout saved");

            // Track activity with all filled fields
            try
            {
                // Build comprehensive description with all filled fields (at least 100 chars)
                var descriptionParts = new List<string>
                {
                    $"Generated {request.WorkoutType} workout",
                    $"{request.Duration} minutes",
                    $"{request.FitnessLevel} level",
                    $"Equipment: {request.Equipment}"
                };

                // Add injuries if provided
                if (request.Injuries != null && request.Injuries.Count > 0)
                {
                    var injuriesStr = string.Join(", ", request.Injuries.Where(i => !string.IsNullOrWhiteSpace(i)));
                    if (!string.IsNullOrWhiteSpace(injuriesStr))
                    {
                        descriptionParts.Add($"Injuries: {injuriesStr}");
                    }
                }

                // Add goals if provided
                if (request.Goals != null && request.Goals.Count > 0)
                {
                    var goalsStr = string.Join(", ", request.Goals.Where(g => !string.IsNullOrWhiteSpace(g)));
                    if (!string.IsNullOrWhiteSpace(goalsStr))
                    {
                        descriptionParts.Add($"Goals: {goalsStr}");
                    }
                }

                var description = string.Join(" • ", descriptionParts);

                // Ensure description is at least 100 characters for database efficiency
                // Add DeviceId and WorkoutId if description is too short
                if (description.Length < 100)
                {
                    var additionalInfo = $" • User: {deviceId.Substring(0, Math.Min(8, deviceId.Length))}... • ID: {workout.WorkoutId}";
                    description += additionalInfo;
                    
                    // If still too short (rare), add more context
                    if (description.Length < 100)
                    {
                        description += $" • Access: {(request.IsFreeUser ? "Free Tier" : "Paid")}";
                    }
                }

                // Build details dictionary with all filled fields
                var details = new Dictionary<string, object>
                {
                    { "workoutType", request.WorkoutType },
                    { "duration", request.Duration },
                    { "fitnessLevel", request.FitnessLevel },
                    { "equipment", request.Equipment },
                    { "isFreeUser", request.IsFreeUser }
                };

                // Add injuries if provided
                if (request.Injuries != null && request.Injuries.Count > 0)
                {
                    var injuriesList = request.Injuries.Where(i => !string.IsNullOrWhiteSpace(i)).ToList();
                    if (injuriesList.Count > 0)
                    {
                        details["injuries"] = injuriesList;
                    }
                }

                // Add goals if provided
                if (request.Goals != null && request.Goals.Count > 0)
                {
                    var goalsList = request.Goals.Where(g => !string.IsNullOrWhiteSpace(g)).ToList();
                    if (goalsList.Count > 0)
                    {
                        details["goals"] = goalsList;
                    }
                }

                await _dynamoService.SaveCustomerActivityAsync(new CustomerActivity
                {
                    DeviceId = deviceId,
                    ActivityType = "workout_generated",
                    Description = description,
                    WorkoutId = workout.WorkoutId,
                    Details = details
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[WorkoutController] Failed to save activity: {ex.Message}");
                // Don't fail the request if activity tracking fails
            }

            // Update usage or deduct token
            // Re-check unlimited access (in case it was granted during this request)
            var currentUnlimitedPurchase = await _dynamoService.GetActiveUnlimitedPurchaseAsync(deviceId);
            if (currentUnlimitedPurchase != null)
            {
                Console.WriteLine("[WorkoutController] User has unlimited access - no deduction needed");
                workout.TokensRemaining = null; // Unlimited
            }
            else if (isFreeUser)
            {
                Console.WriteLine("[WorkoutController] Incrementing free workout usage...");
                var today = DateTime.UtcNow.Date.ToString("yyyy-MM-dd");
                try
                {
                    await _dynamoService.IncrementAnonymousUsageAsync(deviceId, today);
                    var totalUsed = await _dynamoService.GetTotalFreeWorkoutsAsync(deviceId);
                    workout.TokensRemaining = 3 - totalUsed; // Show remaining free workouts
                    Console.WriteLine($"[WorkoutController] Free workouts remaining: {workout.TokensRemaining}");
                }
                catch (Exception ex)
                {
                    // Don't fail a successfully generated workout just because usage tracking failed.
                    Console.WriteLine($"[WorkoutController] Failed to update free usage: {ex.Message}");
                    workout.TokensRemaining = null;
                }
            }
            else
            {
                Console.WriteLine("[WorkoutController] Deducting token...");
                await _tokenService.DeductTokenAsync(deviceId);
                var updatedBalance = await _tokenService.GetTokenBalanceAsync(deviceId);
                workout.TokensRemaining = updatedBalance?.TokensRemaining ?? 0;
                Console.WriteLine("[WorkoutController] Token deducted");
            }

            Console.WriteLine("[WorkoutController] Returning success response");
            Console.WriteLine("[WorkoutController] Returning success response");
            return Ok(workout);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[WorkoutController] Error in GenerateWorkout: {ex.Message}");
            Console.WriteLine($"[WorkoutController] Stack trace: {ex.StackTrace}");
            if (ex.InnerException != null)
            {
                Console.WriteLine($"[WorkoutController] Inner exception: {ex.InnerException.Message}");
            }
            return StatusCode(500, new { message = "Failed to generate workout", error = ex.Message });
        }
    }

    [HttpGet("token-balance")]
    public async Task<IActionResult> GetTokenBalance([FromQuery] string deviceId)
    {
        try
        {
            var balance = await _tokenService.GetTokenBalanceAsync(deviceId);
            if (balance == null)
            {
                return Ok(new { tokensRemaining = 0 });
            }
            return Ok(new { tokensRemaining = balance.TokensRemaining });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Failed to get token balance", error = ex.Message });
        }
    }

    [HttpPost("track-affiliate-click")]
    public async Task<IActionResult> TrackAffiliateClick([FromBody] Models.AffiliateClickRequest request)
    {
        try
        {
            await _affiliateService.TrackAffiliateClickAsync(
                request.DeviceId,
                request.ASIN,
                request.WorkoutId,
                request.LinkText,
                request.SearchQuery,
                request.Category,
                request.Placement,
                request.LinkType
            );
            return Ok(new { message = "Click tracked successfully" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Failed to track click", error = ex.Message });
        }
    }
}


