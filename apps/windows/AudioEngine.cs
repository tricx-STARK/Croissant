using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Runtime.InteropServices;
using NAudio.CoreAudioApi;
using NAudio.CoreAudioApi.Interfaces;

namespace Croissant;

public sealed record OutputInfo(string Id, string Name, float Volume, bool Muted);
public sealed record SessionInfo(string Id, string DeviceId, string Name, float Volume, bool Muted);
public sealed record AudioSnapshot(IReadOnlyList<OutputInfo> Outputs, IReadOnlyList<SessionInfo> Sessions);

// All calls and disposal take place on the UI's STA thread. Keep the COM owners
// alive while their controls are in use. No audio samples are captured or rerendered.
public sealed class AudioEngine : IDisposable
{
    private readonly MMDeviceEnumerator enumerator = new();
    private List<MMDevice> devices = new();
    private Dictionary<string, AudioSessionControl> sessions = new();
    private bool disposed;

    public AudioSnapshot Read()
    {
        var nextDevices = new List<MMDevice>();
        var nextSessions = new Dictionary<string, AudioSessionControl>();
        var outputs = new List<OutputInfo>();
        var rows = new List<SessionInfo>();
        try
        {
            var collection = enumerator.EnumerateAudioEndPoints(DataFlow.Render, DeviceState.Active);
            for (int i = 0; i < collection.Count; i++)
            {
                MMDevice? device = null;
                try
                {
                    device = collection[i];
                    var endpoint = device.AudioEndpointVolume;
                    outputs.Add(new(device.ID, device.FriendlyName, endpoint.MasterVolumeLevelScalar, endpoint.Mute));
                    nextDevices.Add(device);
                    var manager = device.AudioSessionManager;
                    manager.RefreshSessions();
                    var list = manager.Sessions;
                    for (int j = 0; j < list.Count; j++)
                    {
                        AudioSessionControl? session = null;
                        try
                        {
                            session = list[j];
                            if (session.State == AudioSessionState.AudioSessionStateExpired) { session.Dispose(); continue; }
                            var id = device.ID + "|" + session.GetSessionInstanceIdentifier;
                            if (nextSessions.ContainsKey(id)) { session.Dispose(); continue; }
                            var name = SessionName(session);
                            var volume = session.SimpleAudioVolume;
                            rows.Add(new(id, device.ID, name, volume.Volume, volume.Mute));
                            nextSessions.Add(id, session);
                            session = null;
                        }
                        catch (Exception e) when (e is COMException or InvalidOperationException or SystemException)
                        { session?.Dispose(); }
                    }
                }
                catch (Exception e) when (e is COMException or InvalidOperationException or SystemException)
                {
                    if (device != null && !nextDevices.Contains(device)) device.Dispose();
                }
            }
        }
        catch
        {
            foreach (var s in nextSessions.Values) s.Dispose();
            foreach (var d in nextDevices) d.Dispose();
            throw;
        }
        var oldSessions = sessions; var oldDevices = devices;
        sessions = nextSessions; devices = nextDevices;
        foreach (var s in oldSessions.Values) s.Dispose();
        foreach (var d in oldDevices) d.Dispose();
        return new(outputs, rows);
    }

    private static string SessionName(AudioSessionControl session)
    {
        if (session.IsSystemSoundsSession) return "Windows sounds";
        var display = session.DisplayName;
        if (!string.IsNullOrWhiteSpace(display) && !display.StartsWith("@", StringComparison.Ordinal)) return display;
        try
        {
            using var process = Process.GetProcessById((int)session.GetProcessID);
            var title = process.MainWindowTitle;
            if (!string.IsNullOrWhiteSpace(title)) return process.ProcessName;
            return process.ProcessName;
        }
        catch (Exception e) when (e is ArgumentException or InvalidOperationException or System.ComponentModel.Win32Exception)
        { return "Audio session"; }
    }
    public void SetSessionVolume(string id, float value)
    { if (sessions.TryGetValue(id, out var s)) s.SimpleAudioVolume.Volume = Math.Clamp(value, 0, 1); }
    public void SetSessionMute(string id, bool value)
    { if (sessions.TryGetValue(id, out var s)) s.SimpleAudioVolume.Mute = value; }
    public void SetOutputVolume(string id, float value)
    { var d = devices.FirstOrDefault(x => x.ID == id); if (d != null) d.AudioEndpointVolume.MasterVolumeLevelScalar = Math.Clamp(value, 0, 1); }
    public void SetOutputMute(string id, bool value)
    { var d = devices.FirstOrDefault(x => x.ID == id); if (d != null) d.AudioEndpointVolume.Mute = value; }
    public void Dispose()
    {
        if (disposed) return;
        disposed = true;
        foreach (var s in sessions.Values) s.Dispose();
        foreach (var d in devices) d.Dispose();
        enumerator.Dispose();
    }
}
