<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- `/admin` and `/admin-fm` render the same admin dashboard; keep the legacy address working while navigation uses `/admin`.
- Normalize YouTube admin text at the player boundary with shared parsing and playlist options; key playback sessions by channel and content so previous streams cannot update the new session.
- Keep YouTube inline options in the shared player configuration and mount its iframe within the persistent audio bar so navigation preserves the playback session.
- Keep channel links in validated root search state; parse and update with URLSearchParams plus history.replaceState, then synchronize router search so URL values override browser-local defaults, musical maps to public bollywood, and shared listener links need no database.
- Keep radio mode and sleep-timer state in the persistent player; visual mode changes must not unmount the YouTube session.
