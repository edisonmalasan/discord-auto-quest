# Product

Discord Auto Quest is a desktop utility for viewing and working quests the user has accepted in their own Discord desktop client.

## Supported release target

The 1.5 release line targets Windows 10/11 x64 and stable Discord. Linux and macOS compilation does not establish working client integration. A current-user installer and portable archive are supported distribution formats.

## Principles and boundaries

- Discord is the authority for availability, progress, completion, and reward state.
- Quest data is read at runtime and never bundled as a production catalogue or persisted as an account cache.
- A user may deliberately review and confirm acceptance of supported offers in this app. Unknown or special flows continue in Discord. Acceptance while Work is stopped never starts playback or an activity. While the user has explicitly enabled continuous Work, confirmed supported acceptances join its queue; the confirmation explains this.
- Available includes only offers with a confirmed finite, positive Orbs reward, regardless of the game or quantity. Mixed rewards show the matching Orbs reward without summing ambiguous quantities. Ongoing and Completed retain all reward types; this filter does not narrow Work eligibility.
- Standard Desktop/console OR offers may be accepted with Desktop intent. After acceptance, the app selects Desktop through the client and verifies it before queue eligibility. Eligible accepted offers with no selected platform expose Use Desktop; Console-selected offers continue in Discord. Selection never enrolls a quest or enables Work. Unconfirmed selection retains confirmed acceptance and offers recovery without reenrollment.
- Reward claims remain the user's actions in Discord.
- Restarting Discord requires the user's deliberate request and an interruption warning.
- Work applies only to accepted quests. It is explicitly enabled, processes eligible quests sequentially, and automatically stops once all eligible accepted quests finish (returning the control to its stopped state). When explicitly enabled with no eligible quests queued yet, it waits for newly accepted quests until Stop or until accepted work finishes. It never resumes automatically after app launch or an uncertain disconnect.
- Windows release copies allow one running instance per desktop session. Another launch restores and focuses the existing window and shows a five-second notice without changing Work or navigation. Development builds remain independent.
- Stop cancels owned activity and confirms cleanup before another run, update installation, or normal exit. Uncertainty remains visible and blocks dispatch. A Discord client that has exited counts as confirmed cleanup. Progress already reported cannot be undone.
- Achievement-only activity objectives require manual play and are automatically excluded from Work; timed activity tasks remain separate. Ongoing presents the backend-owned active quest and pending order, with skipped and unavailable quests kept visible.
- Completion feedback follows Discord confirmation, with optional Windows notifications for installed copies. Only notification preferences are persisted.
- Installed copies can check for stable updates and install a signed update after explicit confirmation and confirmed Work cleanup. Portable copies receive download links.
- Only the user's own Discord desktop client is controlled. No unrelated process is modified.
- Local connectivity must remain restricted to loopback. No Discord RPC Rich Presence integration is included.
- Sensitive runtime content is obfuscated before encryption and decrypted only in memory. Public validation builds use inert content and reject protected operations. Production builds require private inputs and exact content/version agreement. Artifact checks reject known plaintext markers, private files, maps, and validation identities; these checks do not guarantee secrecy against determined reverse engineering. Existing publicly distributed content remains recoverable.
- The reader locates compatible client records by shape so renamed exports do not silently erase the quest list.
- The app carries an original identity and an independent-project disclaimer.

## Non-goals

Automatic acceptance, reward claims, unattended restarts, account login collection, a bundled catalogue, browser-client support, unattended update installation, and portable in-place updating are excluded. Internal maintenance references belong only in ignored re/.

See docs/ROADMAP.md for verified outcomes and remaining work.
