using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;

var builder = WebApplication.CreateBuilder(args);

// MySQL / MariaDB (XAMPP). Serverio versija nustatoma automatiškai paleidžiant programą.
var connectionString = builder.Configuration.GetConnectionString("Parkavimas")
    ?? throw new InvalidOperationException("Nerastas connection string 'Parkavimas' (appsettings.Development.json).");
var serverVersion = ServerVersion.AutoDetect(connectionString);
builder.Services.AddDbContext<AppDbContext>(o => o.UseMySql(connectionString, serverVersion));

builder.Services.AddControllers()
    // JSON laukų pavadinimai – tiksliai kaip DB stulpeliai (be camelCase)
    .AddJsonOptions(o => o.JsonSerializerOptions.PropertyNamingPolicy = null)
    // Netinkamo formato užklausa -> 400 su lietuvišku pranešimu
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory =
        _ => new BadRequestObjectResult(new { message = "Neteisingi duomenys." }));

// Paprasta cookie autentifikacija
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "Parktronikai.Auth";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Lax;
        o.ExpireTimeSpan = TimeSpan.FromHours(8);
        o.SlidingExpiration = true;
        // API neperadresuoja į prisijungimo puslapį – grąžina 401 / 403
        o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
        o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
    });
builder.Services.AddAuthorization();
// Numerio atpažinimo rezultatas laikomas atmintyje, kol vairuotojas jį patvirtins (IvaziavimaiController)
builder.Services.AddMemoryCache();

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
