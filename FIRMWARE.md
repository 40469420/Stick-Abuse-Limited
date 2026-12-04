# Controller firmware

The Firmware page supports the GameSir G7 Pro 8K over direct USB. Original controller images **2.1.0** (from Connect 1.11.1) **2.2.9** (from Connect 1.16.7) and **2.3.9** (from Connect 1.17.7) are included. Receivers are not flashed. GameSir Connect must be installed for its original updater library, which is not redistributed.

Read the disclaimer and click **I understand Machi** to unlock the controls. Validate an image, accept the per-flash risk checkbox, and type the exact `FLASH <version>` confirmation. Save or discard unsaved profile edits. Fully quit Connect, including its tray process, before flashing.

All four profiles and session information are saved before the Quick Update command. These are settings backups, not complete firmware dumps or guaranteed recovery images. The app validates the bundled 2.2.9 return image and runs a native self-check against an invalid drive before changing controller mode. The worker requires exactly one matching update-mode controller before calling GameSir's write API. Modified or unknown firmware hashes and receiver images are rejected.

Keep USB connected and Windows awake. Do not terminate the app during a write. Controller operations, quitting and update installation are blocked during flashing. Logs are written as the worker runs; use **Open saved profiles and flash log** afterward. There are no automatic flash retries or automatic profile restores.

After completion, rescan and reconnect, then verify the reported version. The development controller reported **0210** after the corrected updater test, confirming 2.1.0 was running on that unit. This does not establish compatibility with every hardware revision, receiver compatibility, calibration preservation, restored RC behavior or guaranteed recovery.

Only open Connect after the Stick Labs updater has finished or stopped. Connect restored the test unit from update mode, but some failures may require hardware repair. Opening Connect with downgraded firmware may automatically upgrade it again. Never run the two updaters together. The vendor's dual-backup option is retained; automatic fallback has not been independently verified on this controller.

## Included image hashes

| Image | SHA-256 |
| --- | --- |
| `GS_G7_Pro_CE_DV_V210_Key.ufw` | `29aa64506ad9fbb347d1e3681a79db4563b78eb93aea6298eae7d952df8e4cae` |
| `GS_G7_Pro_CE_DV_V229_Key.ufw` | `4d2982df76d92f0ef7564a98005c8b01c25e0c9d1f995becbe1afe72e55882c4` |

## Worker checks

The x86 host reserves 2 MB of native stack. Windows PowerShell's 256 KB default reproducibly caused `0xC00000FD` in the vendor device-query routine; the same fixed invalid-drive call completes normally in the replacement host. The vendor DLL is not patched. Firmware data stays pinned for the worker lifetime. A disconnect I/O error during Quick Update is logged and does not skip independent update-mode detection.

Tests cover hash rejection, progress parsing, profile backups, operation/quit locks, handoff errors, host architecture/stack size, and worker success/error handling. Fake-hardware and invalid-drive checks do not flash a connected controller.

## Connect 1.17.7 packages

G7 Pro 8K 2.3.9 and experimental Tarantula 8K 2.4.9 are available alongside the older versions. Both Key and No_Key files are bundled and hash-allowlisted; version buttons select Key. Receiver firmware remains excluded. The native inspect-only test checks the new image identities and versions without querying or writing a device. Tarantula hardware flashing and recovery remain untested. Return-image preflight references remain G7 2.2.9 and Tarantula 2.4.3.

| Image | SHA-256 |
| --- | --- |
| `GS_G7_Pro_CE_DV_V239_Key.ufw` | `aff23b623e02cd02fc510c7432a5fd0f27d071bd1eb991f9a4ae310f3e9c66f4` |
| `GS_G7_Pro_CE_DV_V239_No_Key.ufw` | `34fa51b4ed78dab8d91c7c108faef586bfe09565d0eba7741b563bac29a86cbd` |
| `GS_T3CE_V249_Key.ufw` | `f1f7d912ede9fcb383f4260f270d3922ebe754d0f19db4f656b46f1e683049c0` |
| `GS_T3CE_V249_No_Key.ufw` | `cb6929a9e0f49acacb294b484f2113e3c5af7b28e944b81ceb3312a78ee971b4` |
