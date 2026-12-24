# Changelog

## 0.2.0

- Support DeepSeek Harness 0.4.0-alpha.1: allow it in `engines.dsh` and read
  a workspace's main directory from `workspaceRegistry.environments.mainDirectory`
  (falling back to the 0.3 `workspace.path` spelling) for `session_list`.

## 0.1.0

- First release of the fork, based on `@hualiong/dsh-session-delete` 0.4.4 (MIT).
- New package name `dsh-chat-delete`; client module id and config-page lookup updated.
- Removed the old suite-only configuration-page key.
- Added README (English), changelog, icon and explicit repository metadata.
- Original source and MIT licence preserved.
