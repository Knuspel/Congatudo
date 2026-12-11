# Credits

Congatudo is based on Valetudo and builds on the work of several upstream and
community projects. This file records third-party code and protocol work that has
been adopted or used as a reference.

## @congatudo/core / congatudo/agnoc

- Project: https://github.com/congatudo/agnoc
- Original project: https://github.com/adrigzr/agnoc
- Package used: `@congatudo/core@0.17.3`
- License: MIT

The maintained fork is used for the Cecotec/Conga protocol layer. A local
`patch-package` patch adds the missing edge work-mode mappings (`25`, `26`, `27`,
`29`) until they are available upstream. Relevant upstream work includes:

- Mop-mode `stop()` fix and receive-timeout increase:
  https://github.com/congatudo/agnoc/pull/70 (contributed by `@inspirationally`)
- Version/packaging maintenance:
  https://github.com/congatudo/agnoc/pull/71 (contributed by `@elraro`)
- Cecotec edge-cleaning protocol support:
  https://github.com/congatudo/agnoc/commit/d7da10d
- Original agnoc author: `@adrigzr`

## godiak/Congatudo

- Project: https://github.com/godiak/Congatudo
- License: Apache-2.0 (same as Congatudo)

The following branches have been used as references and/or sources for
Cecotec/Conga improvements:

- `cecotec-conga-cleaning-improvements` — edge-cleaning capability and UI
  (ported and adapted):
  https://github.com/godiak/Congatudo/tree/cecotec-conga-cleaning-improvements
- `cecotec-zone-cleaning-iterations` — zone-cleaning iteration support
  (reference/planned):
  https://github.com/godiak/Congatudo/tree/cecotec-zone-cleaning-iterations
- `cecotec-segment-cleaning-iterations` — segment-cleaning iteration support
  (reference/planned):
  https://github.com/godiak/Congatudo/tree/cecotec-segment-cleaning-iterations
- `ui-configurable-map-measurement-labels` — configurable map measurement labels
  and manual/automatic zone ordering (ported and adapted):
  https://github.com/godiak/Congatudo/tree/ui-configurable-map-measurement-labels

Contributed by `@godiak`.

## Notes

- Code copied or adapted from these projects must retain the original license
  and attribution. Congatudo itself is licensed under Apache-2.0.
- When a specific change is ported, the corresponding commit should reference
  the upstream author/project and, where appropriate, include a
  `Co-authored-by:` trailer.
