import { discoverLive } from './hid'

// A faulty native HID enumeration or probe must not terminate the desktop app.
process.parentPort.once('message', ({ data }) => {
  void discoverLive(data).then(
    devices => process.parentPort.postMessage(devices),
    () => process.parentPort.postMessage(null)
  )
})
