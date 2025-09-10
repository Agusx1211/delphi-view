
import { trackers } from '@0xsequence/sessions'
import { State } from "@0xsequence/wallet-core"
import { NETWORKS } from './NetworksStore'
import { SEQUENCE_CONTEXT } from './ContextStore'

// export const TRACKER = new trackers.remote.RemoteConfigTracker('https://fun-sessions.sequence.app')

export const REMOTE_TRACKER = new trackers.remote.RemoteConfigTracker('https://sessions.sequence.app')
export const REMOTE_TRACKER_V3 = new State.Sequence.Provider()

export const TRACKER = new trackers.CachedTracker(
  REMOTE_TRACKER,
  new trackers.local.LocalConfigTracker(NETWORKS[0].provider!),
  SEQUENCE_CONTEXT
)

export const TRACKER_V3 = new State.Cached({
  source: REMOTE_TRACKER_V3,
  cache: new State.Local.Provider()
})