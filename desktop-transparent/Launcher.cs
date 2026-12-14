using System;
using System.Diagnostics;
using System.IO;
using System.Text.RegularExpressions;
using System.Windows.Forms;
internal static class Launcher {
    private static bool Normal(string path) {
        return (File.GetAttributes(path) & FileAttributes.ReparsePoint) == 0;
    }
    private static string ResolveVersion(string root, string value) {
        try {
            string home = root;
            if (value != "base") {
                if (!Regex.IsMatch(value, @"^(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$")) return null;
                string versions = Path.Combine(root, ".bana-versions");
                home = Path.Combine(versions, value);
                if (!Directory.Exists(home) || !Normal(versions) || !Normal(home)) return null;
            }
            string runtime = Path.Combine(home, "runtime");
            string exe = Path.Combine(runtime, "electron.exe");
            return File.Exists(exe) && Normal(runtime) && Normal(exe) ? exe : null;
        } catch { return null; }
    }
    private static string ResolveRuntime(string root) {
        try {
            string selected = Path.Combine(root, ".bana-active.txt");
            if (File.Exists(selected) && Normal(selected) && new FileInfo(selected).Length <= 100) {
                foreach (string line in File.ReadAllLines(selected)) {
                    string runtime = ResolveVersion(root, line);
                    if (runtime != null) return runtime;
                }
            }
        } catch { /* Keep the original install usable if the version marker is damaged. */ }
        return ResolveVersion(root, "base");
    }
    [STAThread] private static void Main() {
        try {
            string runtime=ResolveRuntime(AppDomain.CurrentDomain.BaseDirectory);
            if(runtime==null)throw new FileNotFoundException("請先解壓縮完整資料夾，再開啟 BANA-Forest-Desktop.exe；請保留 runtime 資料夾。");
#if MINI_STUDY
            const string mode="--mini-study";
#else
            const string mode="";
#endif
            // Both shortcuts share Electron’s normal profile and single-instance lock.
            // Never close another BANA window just to switch views.
            Process.Start(new ProcessStartInfo(runtime,mode){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(runtime)});
        }catch(Exception error){MessageBox.Show(error.Message,"BANA Forest");}
    }
}

