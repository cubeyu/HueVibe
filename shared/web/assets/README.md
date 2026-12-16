# shared/web/assets

This folder is reserved for frontend-referenced assets. To avoid maintaining two copies,
prototype media (icons, reward QR plate) lives in the repository-root `assets/` and is
referenced from `shared/web/` via `../../assets/…`. Do not duplicate images here unless a
resource is specific to the shared web layer.

本目录为前端素材预留位。原型素材（图标、赞赏码面）统一放在根目录 `assets/`，
`shared/web/` 通过 `../../assets/…` 引用，避免重复维护；仅当素材为前端层专属时才在此放置。
