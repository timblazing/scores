// The phone's saved settings, in the browser's localStorage under the same keys.
const storage = {
  getItemSync: (key) => localStorage.getItem(key),
  setItemSync: (key, value) => localStorage.setItem(key, value),
}
export default storage
