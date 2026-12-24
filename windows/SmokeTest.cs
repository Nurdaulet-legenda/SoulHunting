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
        for (int i = 0; i < 150; i++)
        {
            if (await core.ExecuteScriptAsync("window.G?.state === 'title' || G.state === 'title'") == "true") break;
            await Task.Delay(100);
        }
        if (await core.ExecuteScriptAsync("G.state") != "\"title\"")
            throw new Exception(await core.ExecuteScriptAsync("JSON.stringify([G.state,G.error,document.body.innerText])"));
        await Check("!G.error && !saveWarning && page.rows.length===6");
        if (resume)
        {
            await Check("profile?.hero==='fire_reaper' && page.index===0 && options.detail===false");
            await Check("pageKey('Enter');for(let i=0;i<120;i++)update(1/60);G.state==='hall' && hall.p.kind==='fire_reaper'");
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
        await Check("options.detail=false;profile=fresh();profile.hero='fire_reaper';save();!saveWarning");
        return "PASS: menu, assets, fullscreen, window restore, save";
    }
}
