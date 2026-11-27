using Amazon.DynamoDBv2;
using AIWorkoutNow.Api.Controllers;
using AIWorkoutNow.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;

namespace AIWorkoutNow.Api.Tests;

public class AmazonAssociateTagTests
{
    private static T? GetProp<T>(object obj, string name) =>
        (T?)obj.GetType().GetProperty(name)?.GetValue(obj);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("a27a1e1fq1ncs-20")]
    [InlineData("aiworkoutnow-20")]
    [InlineData("AIWORKOUTNOW-20")]
    [InlineData("not-a-tag")]
    [InlineData("tag-21")]
    public void TryNormalize_RejectsMissingAndUnverifiedIds(string? raw)
    {
        var ok = AmazonAssociateTag.TryNormalize(raw, out var tag, out var error);
        Assert.False(ok);
        Assert.Equal("", tag);
        Assert.False(string.IsNullOrWhiteSpace(error));
    }

    [Fact]
    public void TryNormalize_AcceptsAValidConfiguredTag()
    {
        var ok = AmazonAssociateTag.TryNormalize(" exampletag-20 ", out var tag, out var error);
        Assert.True(ok);
        Assert.Equal("exampletag-20", tag);
        Assert.Null(error);
    }

    [Fact]
    public void SearchLink_OmitsTag_WhenConfiguredIdIsRejected()
    {
        var service = CreateService("a27a1e1fq1ncs-20");
        var link = service.GenerateAffiliateLink("Resistance Bands");

        Assert.StartsWith("https://www.amazon.com/s?k=Resistance%20Bands", link);
        Assert.DoesNotContain("tag=", link);
        Assert.DoesNotContain("a27a1e1fq1ncs-20", link);
        Assert.DoesNotContain("aiworkoutnow-20", link);
        Assert.DoesNotContain("/dp/", link);
    }

    [Fact]
    public void SearchLink_UsesTheConfiguredTag()
    {
        var service = CreateService("exampletag-20");
        var link = service.GenerateAffiliateLink("Adjustable Dumbbells");

        Assert.Contains("k=Adjustable%20Dumbbells", link);
        Assert.Contains("tag=exampletag-20", link);
        Assert.DoesNotContain("/dp/", link);
    }

    [Fact]
    public void ProductLink_RequiresARealAsinShape()
    {
        var service = CreateService("exampletag-20");
        var link = service.GenerateAffiliateLink("B0EXAMPLE1");

        Assert.StartsWith("https://www.amazon.com/dp/B0EXAMPLE1?", link);
        Assert.Contains("tag=exampletag-20", link);
    }

    [Fact]
    public async Task GetAmazonAssociateTag_DoesNotReturnARejectedId()
    {
        var config = new Mock<IConfigService>();
        config.Setup(s => s.GetAmazonAssociateIdAsync()).ReturnsAsync("aiworkoutnow-20");
        var controller = new PricingController(
            new Mock<IDynamoDBService>().Object,
            config.Object,
            new Mock<IEmailService>().Object);

        var result = await controller.GetAmazonAssociateTag();
        var ok = Assert.IsAssignableFrom<OkObjectResult>(result);
        Assert.Equal("", GetProp<string>(ok.Value!, "tag"));
        Assert.False(GetProp<bool>(ok.Value!, "affiliateEnabled"));
    }

    private static AmazonAffiliateService CreateService(string configuredTag)
    {
        var config = new Mock<IConfigService>();
        config.Setup(c => c.GetAmazonAssociateIdAsync()).ReturnsAsync(configuredTag);
        return new AmazonAffiliateService(new Mock<IAmazonDynamoDB>().Object, config.Object);
    }
}
