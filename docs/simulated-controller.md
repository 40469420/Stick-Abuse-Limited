# Simulated controller

This optional desktop mode allows PC macros on standard controller buttons. Hardware-stored macros remain separate and need no virtual driver.

## User setup

Open Workspace > Simulated controller. The page checks ViGEmBus, HidHide and the physical controller together. Install ViGEmBus with the in-app button if needed; install HidHide from the official link, then refresh setup. Windows may require a restart after installation. Connect a G7 Pro 8K or Tarantula 8K using the sidebar. The app selects a source automatically only when its vendor and product IDs uniquely match the connected model. With multiple matching devices, choose one or use Detect by movement; moving another controller or multiple controllers cannot select a source automatically.

Use Edit PC macros to prepare and save macros before playback starts. Editing a PC macro while stopped shows a four-second toast: “Simulated controller must be turned ON”. Hardware macros do not show this toast. Start simulated controller explicitly enables playback and applies automatic double-input protection; no separate warning dialog or acknowledgment checkbox is shown. Starting never installs drivers automatically.

Automatic protection matches the connected vendor interface to its exact Windows container, registers Stick Abuse and its playback helper, and hides the matching gamepad and XInput parent paths. A separate process outside the allow list must no longer see the physical source, while the playback helper must still see it, before playback starts. Existing unrelated hiding rules are preserved. Inverse mode requires resolving that existing setup first.

## Macros and persistence

PC macros can be edited with playback stopped or running. The trigger replaces that button in the virtual output. Hold-to-run, press-once and press-again-to-stop looping modes use the sequential macro editor. Keyboard, mouse, Xbox buttons and stick directions are supported outputs. Vendor-specific buttons can be triggers when exposed by vendor reports, but not every vendor button can be represented as Xbox output.

Macros save in `virtual-controller-G7ProCE.json` or `virtual-controller-T3CE.json` in local app data, independently of controller backups. Playback is always off on launch. Closing to the tray preserves playback; Quit stops it after a warning. Disconnect, stale input, native failure, app renderer failure and heartbeat loss stop playback. Reconnect requires starting again. Recording pauses PC macro playback.

Hardware bindings pass through. Enabled PC macro triggers suppress their mapped controller outputs. Shared outputs, firmware keyboard/mouse bindings, turbo/toggle on triggers, active hardware macros and Shift can conflict; preflight names the affected buttons without rewriting the controller. Keep the active hardware profile unchanged during playback. Controller writes and measurements remain blocked until playback stops.

## Rumble and cleanup

Xbox 360 large/small motor feedback is forwarded to the selected physical XInput source. Strengths map from 8-bit feedback to 16-bit XInput vibration. Each changed output verifies the physical identity first. Stop releases vibration before device visibility is restored; abnormal host exit requests an identity-checked emergency release. Xbox 360 output does not represent trigger-specific haptics.

Only session-owned HidHide changes are removed on stop or failed startup. A local recovery journal and independent watcher restore those changes after app exit, retrying next launch if cleanup was unavailable. Restore physical controller retries manually. Existing unrelated active rules are preserved; inactive unrelated entries are temporarily set aside and restored with hiding disabled.

## Performance and validation

Native passthrough preserves signed 16-bit XInput axes. The default maximum polling rate is 1000 Hz. Higher rates cost CPU and do not prove fresh reports or reduced latency. Only changed states are submitted. Macro triggers use the vendor stream and Windows scheduling. Displayed timings measure submissions and driver calls, not end-to-end latency.

Tests cover source matching, macro timing, lifecycle/persistence, installer rejection, hiding recovery and native feedback delivery/cleanup with fake devices. The test suite installs no driver and injects no real input. Physical rumble, virtual output and latency still need a connected-controller check. Keyboard/mouse injection may be denied by Windows or games.

References: [ViGEm feedback API](https://github.com/nefarius/ViGEmClient/blob/master/include/ViGEm/Client.h), [XInputSetState](https://learn.microsoft.com/en-us/windows/win32/api/xinput/nf-xinput-xinputsetstate), [HidHide CLI](https://docs.nefarius.at/projects/HidHide/CLI-Usage/). Source identity uses the XInput extended capability layout documented in [SDL](https://github.com/libsdl-org/SDL/blob/main/src/core/windows/SDL_xinput.h); ViGEm's reported virtual user index is not used to reject sources because of [its reported index issue](https://github.com/nefarius/ViGEmClient/issues/31).
