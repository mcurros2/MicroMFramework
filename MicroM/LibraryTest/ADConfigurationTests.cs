using MicroM.Configuration;
using MicroM.Web.Services;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace LibraryTest;

[TestClass]
public class ADConfigurationTests
{
    [TestMethod]
    [DataRow("user@example.com", true)]
    [DataRow("User@EXAMPLE.COM", true)]
    [DataRow("USER@Example.Com", true)]
    [DataRow("user@other.example.com", false)]
    [DataRow("invalid-email", false)]
    public void GetADConfiguration_MatchesTheFullDomainIgnoringCase(string email, bool matches)
    {
        var config = new ADConfigurationOption { ADUserPrincipalDomain = "Example.com" };
        var app = new ApplicationOption
        {
            ADConfiguration = new() { [config.ADUserPrincipalDomain] = config }
        };

        Assert.AreSame(matches ? config : null, app.GetADConfiguration(email));
    }

    [TestMethod]
    public void GetADConfiguration_RejectsAmbiguousDomains()
    {
        var app = new ApplicationOption
        {
            ADConfiguration = new()
            {
                ["example.com"] = new() { ADUserPrincipalDomain = "example.com" },
                ["EXAMPLE.COM"] = new() { ADUserPrincipalDomain = "EXAMPLE.COM" }
            }
        };

        Assert.IsNull(app.GetADConfiguration("user@example.com"));
    }
}
