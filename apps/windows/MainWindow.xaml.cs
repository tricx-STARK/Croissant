using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using Forms = System.Windows.Forms;
using Drawing = System.Drawing;

namespace Croissant;

public partial class MainWindow : Window
{
    private AudioEngine? audio;
    private AudioSnapshot snapshot = new(Array.Empty<OutputInfo>(), Array.Empty<SessionInfo>());
    private readonly DispatcherTimer poll = new() { Interval = TimeSpan.FromSeconds(3) };
    private readonly DispatcherTimer clock = new() { Interval = TimeSpan.FromSeconds(1) };
    private readonly Dictionary<string, SessionCard> cards = new();
    private Forms.NotifyIcon? tray;
    private bool updating, exiting, notesLoaded;
    private DateTime? awakeUntil;
    private string? selectedDevice;
    private static string NotesPath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Croissant", "scratchpad.txt");

    private sealed record SessionCard(StackPanel Panel, Slider Slider, TextBlock Percent, Button Mute);

    public MainWindow()
    {
        InitializeComponent();
        poll.Tick += (_, _) => { if (IsVisible && Mouse.Captured is not Thumb && !DevicePicker.IsDropDownOpen) RefreshAudio(); };
        clock.Tick += (_, _) => UpdateAwake();
    }

    private void OnLoaded(object sender, RoutedEventArgs e)
    {
        try
        {
            audio = new AudioEngine();
            RefreshAudio();
            poll.Start();
        }
        catch (Exception ex) { Status.Text = "Audio unavailable: " + ex.Message; }
        try
        {
            Notes.Text = File.Exists(NotesPath) ? File.ReadAllText(NotesPath) : "";
            notesLoaded = true;
        }
        catch (IOException) { notesLoaded = true; Status.Text = "Could not read the scratchpad."; }
        var menu = new Forms.ContextMenuStrip();
        menu.Items.Add("Open Croissant", null, (_, _) => RestoreWindow());
        menu.Items.Add("Volume mixer", null, (_, _) => { RestoreWindow(); ShowMixer(this, new RoutedEventArgs()); });
        menu.Items.Add(new Forms.ToolStripSeparator());
        menu.Items.Add("Exit", null, (_, _) => ExitApp());
        tray = new Forms.NotifyIcon
        {
            Text = "Croissant",
            Icon = Drawing.Icon.ExtractAssociatedIcon(Environment.ProcessPath!) ?? Drawing.SystemIcons.Application,
            ContextMenuStrip = menu, Visible = true
        };
        tray.DoubleClick += (_, _) => RestoreWindow();
        clock.Start();
    }

    private void RefreshAudio()
    {
        if (audio == null) return;
        try
        {
            snapshot = audio.Read();
            updating = true;
            var current = DevicePicker.ItemsSource as IReadOnlyList<OutputInfo>;
            bool change = current == null || !current.Select(d => (d.Id, d.Name))
                .SequenceEqual(snapshot.Outputs.Select(d => (d.Id, d.Name)));
            if (change)
            {
                DevicePicker.ItemsSource = snapshot.Outputs;
                var pick = snapshot.Outputs.FirstOrDefault(d => d.Id == selectedDevice) ?? snapshot.Outputs.FirstOrDefault();
                DevicePicker.SelectedItem = pick;
                selectedDevice = pick?.Id;
            }
            var device = snapshot.Outputs.FirstOrDefault(d => d.Id == selectedDevice);
            MasterSlider.IsEnabled = MasterMute.IsEnabled = device != null;
            if (device != null)
            {
                MasterSlider.Value = device.Volume * 100;
                MasterPercent.Text = $"{Math.Round(device.Volume * 100)}%";
                MasterMute.Content = device.Muted ? "Unmute" : "Mute";
            }
            else MasterPercent.Text = "—";
            RefreshCards();
            Status.Text = snapshot.Outputs.Count == 0 ? "No active audio outputs found." : "Windows Core Audio · shared-mode sessions";
        }
        catch (Exception ex) { Status.Text = "Audio refresh failed: " + ex.Message; }
        finally { updating = false; }
    }

    private void RefreshCards()
    {
        var rows = snapshot.Sessions.Where(s => s.DeviceId == selectedDevice)
            .OrderBy(s => s.Name, StringComparer.CurrentCultureIgnoreCase).ThenBy(s => s.Id).ToList();
        if (!cards.Keys.OrderBy(x => x).SequenceEqual(rows.Select(s => s.Id).OrderBy(x => x)))
        {
            cards.Clear();
            SessionList.Children.Clear();
            foreach (var row in rows)
            {
                var card = MakeCard(row);
                cards.Add(row.Id, card);
                SessionList.Children.Add(card.Panel);
            }
        }
        if (rows.Count == 0)
        {
            if (SessionList.Children.Count == 0)
                SessionList.Children.Add(new TextBlock
                {
                    Text = "Play audio in an app to see its session here.",
                    Foreground = (Brush)FindResource("Muted"), Margin = new Thickness(4, 12, 0, 0)
                });
        }
        else
        {
            if (SessionList.Children.Count != cards.Count)
            {
                SessionList.Children.Clear();
                foreach (var row in rows) SessionList.Children.Add(cards[row.Id].Panel);
            }
            foreach (var row in rows)
            {
                var card = cards[row.Id];
                card.Slider.Value = row.Volume * 100;
                card.Percent.Text = $"{Math.Round(row.Volume * 100)}%";
                card.Mute.Content = row.Muted ? "Unmute" : "Mute";
            }
        }
    }

    private SessionCard MakeCard(SessionInfo row)
    {
        var panel = new StackPanel { Margin = new Thickness(0, 0, 0, 10) };
        var box = new Border
        {
            Background = (Brush)FindResource("Panel"), CornerRadius = new CornerRadius(12),
            Padding = new Thickness(14), Child = panel
        };
        // Wrap the border in the panel returned to the list.
        var outer = new StackPanel();
        outer.Children.Add(box);
        panel.Children.Add(new TextBlock { Text = "♫  " + row.Name, FontWeight = FontWeights.SemiBold, FontSize = 16 });
        var grid = new Grid { Margin = new Thickness(0, 8, 0, 0) };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(48) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var slider = new Slider { Minimum = 0, Maximum = 100, Value = row.Volume * 100, VerticalAlignment = VerticalAlignment.Center };
        var percent = new TextBlock { Text = $"{Math.Round(row.Volume * 100)}%", VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center };
        var mute = new Button { Content = row.Muted ? "Unmute" : "Mute" };
        Grid.SetColumn(percent, 1); Grid.SetColumn(mute, 2);
        grid.Children.Add(slider); grid.Children.Add(percent); grid.Children.Add(mute); panel.Children.Add(grid);
        slider.ValueChanged += (_, e) =>
        {
            percent.Text = $"{Math.Round(e.NewValue)}%";
            if (!updating) TryAudio(() => audio?.SetSessionVolume(row.Id, (float)(e.NewValue / 100)));
        };
        mute.Click += (_, _) =>
        {
            var now = snapshot.Sessions.FirstOrDefault(s => s.Id == row.Id);
            if (now != null) TryAudio(() => audio?.SetSessionMute(row.Id, !now.Muted));
            RefreshAudio();
        };
        return new SessionCard(outer, slider, percent, mute);
    }

    private void TryAudio(Action action)
    {
        try { action(); }
        catch (Exception ex) { Status.Text = "Audio control failed: " + ex.Message; }
    }

    private void DeviceChanged(object sender, SelectionChangedEventArgs e)
    {
        if (updating || DevicePicker.SelectedItem is not OutputInfo d) return;
        selectedDevice = d.Id;
        RefreshAudio();
    }
    private void MasterChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (MasterPercent != null) MasterPercent.Text = $"{Math.Round(e.NewValue)}%";
        if (!updating && selectedDevice != null) TryAudio(() => audio?.SetOutputVolume(selectedDevice, (float)(e.NewValue / 100)));
    }
    private void ToggleMaster(object sender, RoutedEventArgs e)
    {
        var d = snapshot.Outputs.FirstOrDefault(x => x.Id == selectedDevice);
        if (d != null) TryAudio(() => audio?.SetOutputMute(d.Id, !d.Muted));
        RefreshAudio();
    }
    private void OpenRouting(object sender, RoutedEventArgs e)
    {
        try { Process.Start(new ProcessStartInfo("ms-settings:apps-volume") { UseShellExecute = true }); }
        catch (Exception ex) { Status.Text = "Could not open Windows settings: " + ex.Message; }
    }
    private void ShowPage(FrameworkElement page)
    {
        MixerPage.Visibility = page == MixerPage ? Visibility.Visible : Visibility.Collapsed;
        ToolsPage.Visibility = page == ToolsPage ? Visibility.Visible : Visibility.Collapsed;
        AboutPage.Visibility = page == AboutPage ? Visibility.Visible : Visibility.Collapsed;
    }
    private void ShowMixer(object sender, RoutedEventArgs e) => ShowPage(MixerPage);
    private void ShowTools(object sender, RoutedEventArgs e) => ShowPage(ToolsPage);
    private void ShowAbout(object sender, RoutedEventArgs e) => ShowPage(AboutPage);
    private void RestoreWindow()
    {
        Show(); WindowState = WindowState.Normal; Activate(); RefreshAudio();
    }
    private void OnClosing(object? sender, CancelEventArgs e)
    {
        if (!exiting) { e.Cancel = true; Hide(); return; }
        poll.Stop(); clock.Stop();
        ReleaseAwake();
        audio?.Dispose();
        if (tray != null) { tray.Visible = false; tray.ContextMenuStrip?.Dispose(); tray.Dispose(); }
    }
    private void ExitApp()
    {
        exiting = true;
        Close();
        Application.Current.Shutdown();
    }

    [DllImport("kernel32.dll")]
    private static extern uint SetThreadExecutionState(uint flags);
    private const uint Continuous = 0x80000000, SystemRequired = 1, DisplayRequired = 2;
    private void StartAwake(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && int.TryParse(b.Tag?.ToString(), out int minutes))
        {
            if (SetThreadExecutionState(Continuous | SystemRequired | DisplayRequired) == 0)
            { Status.Text = "Windows could not keep the system awake."; return; }
            awakeUntil = DateTime.UtcNow.AddMinutes(minutes);
            UpdateAwake();
        }
    }
    private void ReleaseAwake() { SetThreadExecutionState(Continuous); awakeUntil = null; }
    private void StopAwake(object sender, RoutedEventArgs e) { ReleaseAwake(); UpdateAwake(); }
    private void UpdateAwake()
    {
        if (awakeUntil is DateTime until && until > DateTime.UtcNow)
            AwakeStatus.Text = $"Active · {Math.Ceiling((until - DateTime.UtcNow).TotalMinutes)} min remaining";
        else
        {
            if (awakeUntil != null) ReleaseAwake();
            AwakeStatus.Text = "Inactive";
        }
    }
    private void NotesChanged(object sender, TextChangedEventArgs e)
    {
        if (!notesLoaded) return;
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(NotesPath)!);
            File.WriteAllText(NotesPath, Notes.Text);
        }
        catch (IOException) { Status.Text = "Could not save the scratchpad."; }
        catch (UnauthorizedAccessException) { Status.Text = "Could not save the scratchpad."; }
    }
    private void CaptureScreen(object sender, RoutedEventArgs e)
    {
        try
        {
            Hide();
            // Capture after the window has been hidden and the desktop has repainted.
            Dispatcher.InvokeAsync(() =>
            {
                try
                {
                    var bounds = Forms.SystemInformation.VirtualScreen;
                    using var image = new Drawing.Bitmap(bounds.Width, bounds.Height);
                    using (var g = Drawing.Graphics.FromImage(image))
                        g.CopyFromScreen(bounds.Left, bounds.Top, 0, 0, bounds.Size);
                    var dialog = new Microsoft.Win32.SaveFileDialog
                    { Filter = "PNG image|*.png", FileName = $"Croissant-{DateTime.Now:yyyyMMdd-HHmmss}.png" };
                    if (dialog.ShowDialog() == true) image.Save(dialog.FileName, Drawing.Imaging.ImageFormat.Png);
                }
                catch (Exception ex) { Status.Text = "Screenshot failed: " + ex.Message; }
                finally { RestoreWindow(); }
            }, DispatcherPriority.ApplicationIdle);
        }
        catch (Exception ex) { RestoreWindow(); Status.Text = "Screenshot failed: " + ex.Message; }
    }
}
