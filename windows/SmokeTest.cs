using Microsoft.Web.WebView2.Core;

namespace SoulHunting;

// These checks run against the published executable with a separate WebView2 profile.
internal static class SmokeTest
{
    internal static async Task<string> Run(Form window, CoreWebView2 core, string root, bool resume)
    {
        async Task Check(string expression)
        {
            string result = await core.ExecuteScriptAsync(expression);
            if (result != "true") throw new Exception(expression + " => " + result);
        }
        async Task Capture(string name)
        {
            await Task.Delay(350);
            using var file = File.Create(Path.Combine(root, name + ".png"));
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, file);
        }
        // The studio intro plays first, about seven seconds.
        for (int i = 0; i < 250; i++)
        {
            if (await core.ExecuteScriptAsync("window.G?.state === 'title' || G.state === 'title'") == "true") break;
            await Task.Delay(100);
        }
        if (await core.ExecuteScriptAsync("G.state") != "\"title\"")
            throw new Exception(await core.ExecuteScriptAsync("JSON.stringify([G.state,G.error,document.body.innerText])"));
        await Check("!G.error && !saveWarning && page.rows.length===6");
        await Check("!intro.on && intro.t>6 && sound.played['intro.logo']===1");
        // Sound must start without a click and be rendered by the background workers.
        for (int i = 0; i < 200 && await core.ExecuteScriptAsync("!!sound.deck") != "true"; i++) await Task.Delay(100);
        await Check("!sound.slow && sound.mix?.ctx.state==='running' && sound.deck?.name==='title'");
        if (resume)
        {
            await Check("profile?.hero==='moon' && page.index===0 && options.detail===false");
            await Check("pageKey('Enter');for(let i=0;i<120;i++)update(1/60);G.state==='hall' && hall.p.kind==='moon'");
            await Capture("hall");
            return "PASS: profile and settings restored after exit";
        }
        await Check("page.age=1;render();true");
        await Capture("menu");
        await Check("settings(titleScreen,1);pageKey('Enter');true");
        await Task.Delay(400);
        if (window.FormBorderStyle != FormBorderStyle.None) throw new Exception("fullscreen failed");
        await Check("dispatchEvent(new KeyboardEvent('keydown',{code:'F11'}));true");
        await Task.Delay(400);
        if (window.FormBorderStyle == FormBorderStyle.None) throw new Exception("window restore failed");
        window.WindowState = FormWindowState.Minimized;
        await Task.Delay(700);
        string minimized = await core.ExecuteScriptAsync("document.hidden+' '+sound.mix.ctx.state");
        window.WindowState = FormWindowState.Normal;
        await Task.Delay(700);
        await Check("options.detail=false;profile=fresh();profile.hero='moon';save();!saveWarning");
        return "PASS: intro, menu, assets, sound, fullscreen, window restore, save " + minimized;
    }
}
