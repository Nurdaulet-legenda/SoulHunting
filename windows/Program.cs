using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Reflection;

namespace SoulHunting;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        string? check = args.FirstOrDefault() is "--check-save" or "--check-read" ? args[0] : null;
        using var instance = new Mutex(true, @"Local\SoulHunting.Unit" + (check == null ? "" : ".Test"), out var first);
        if (!first)
        {
            if (check == null) MessageBox.Show("Игра уже запущена. Переключись на неё через Alt+Tab.", "Soul Hunting");
            return 2;
        }
        using var window = new GameWindow(check);
        Application.Run(window);
        return window.ExitCode;
    }
}

internal sealed class GameWindow : Form
{
    private const string Origin = "https://game.soul-hunting.invalid/";
    private const string StartUrl = Origin + "web-prototype/index.html";
    private readonly WebView2 view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(7, 6, 11) };
    private readonly string? check;
    private Rectangle restoredBounds;
    private FormWindowState restoredState;
    private readonly string root = Path.Combine(Environment.GetFolderPath(
        Environment.SpecialFolder.LocalApplicationData), "Soul Hunting");
    internal int ExitCode { get; private set; }

    internal GameWindow(string? check)
    {
        this.check = check;
        Text = "Soul Hunting — Бета 0.4.1";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.PrimaryScreen!.WorkingArea;
        int w = Math.Min(1280, Math.Min(area.Width - 60, (area.Height - 100) * 16 / 9));
        ClientSize = new Size(w, w * 9 / 16);
        MinimumSize = new Size(640, 400);
        BackColor = view.DefaultBackgroundColor;
        Controls.Add(view);
        if (check != null)
        {
            ShowInTaskbar = false;
            Opacity = 0;
            root = Path.Combine(root, "Diagnostics");
        }
        Shown += Start;
    }

    private async void Start(object? sender, EventArgs e)
    {
        try
        {
            Directory.CreateDirectory(root);
            var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(root, "WebView2"),
                new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required")); // music starts with the menu
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(environment);
            if (IsDisposed) return;
            var core = view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsPinchZoomEnabled = false;
            core.Settings.IsSwipeNavigationEnabled = false;
            view.AllowExternalDrop = false;
            core.NavigationStarting += (_, nav) => nav.Cancel = nav.Uri != StartUrl;
            core.NewWindowRequested += (_, popup) => popup.Handled = true;
            core.WebMessageReceived += (_, message) =>
            {
                if (message.Source != StartUrl) return;
                switch (message.WebMessageAsJson)
                {
                    case "\"fullscreen\"": SetFullscreen(true); break;
                    case "\"window\"": SetFullscreen(false); break;
                    case "\"exit\"": BeginInvoke(Close); break;
                }
            };
            var assembly = Assembly.GetExecutingAssembly();
            // Only serve files embedded at build time. No server, disk paths or external navigation.
            var resources = assembly.GetManifestResourceNames()
                .ToDictionary(n => Origin + n.Replace('\\', '/').Replace("../", ""), n => n);
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, request) =>
            {
                if (!resources.TryGetValue(request.Request.Uri, out var name))
                {
                    request.Response = environment.CreateWebResourceResponse(null, 404, "Not Found", "");
                    return;
                }
                string mime = Path.GetExtension(name) switch
                {
                    ".png" => "image/png",
                    ".js" => "text/javascript; charset=utf-8",
                    ".mp4" => "video/mp4",
                    _ => "text/html; charset=utf-8"
                };
                request.Response = environment.CreateWebResourceResponse(assembly.GetManifestResourceStream(name),
                    200, "OK", "Content-Type: " + mime + "\r\nCache-Control: no-store");
            };
            core.NavigationCompleted += async (_, nav) =>
            {
                if (IsDisposed) return;
                if (!nav.IsSuccess) { Fail("Ошибка загрузки игры: " + nav.WebErrorStatus); return; }
                view.Focus();
                if (check != null)
                {
                    try
                    {
                        var result = await SmokeTest.Run(this, core, root, check == "--check-read");
                        File.WriteAllText(Path.Combine(root, check + ".txt"), result);
                        Close();
                    }
                    catch (Exception error) { Fail(error.ToString()); }
                }
            };
            core.Navigate(StartUrl);
        }
        catch (Exception error)
        {
            if (!IsDisposed) Fail(error is WebView2RuntimeNotFoundException
                ? "Для игры установи Microsoft Edge WebView2 Runtime." : error.ToString());
        }
    }

    private void SetFullscreen(bool enabled)
    {
        if (enabled == (FormBorderStyle == FormBorderStyle.None)) return;
        if (enabled)
        {
            var screen = Screen.FromControl(this);
            restoredState = WindowState;
            restoredBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = screen.Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = restoredBounds;
            WindowState = restoredState;
        }
        view.Focus();
    }

    private void Fail(string message)
    {
        ExitCode = 1;
        if (check == null) MessageBox.Show(this, message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
        else File.WriteAllText(Path.Combine(root, check + ".txt"), message);
        Close();
    }
}
