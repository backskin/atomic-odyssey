/** Coalesce simultaneous requests. A rejected request must never poison a retry. */
export class ResourceCache<T> {
  private pending = new Map<string, Promise<T>>()
  get(key: string, loader: () => Promise<T>): Promise<T> {
    const hit = this.pending.get(key)
    if (hit) return hit
    const request = Promise.resolve()
      .then(loader)
      .catch((error) => {
        this.pending.delete(key)
        throw error
      })
    this.pending.set(key, request)
    return request
  }
}
export class LatestRoute {
  private epoch = 0
  start() {
    const version = ++this.epoch
    return () => this.epoch === version
  }
}
