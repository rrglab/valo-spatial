# Agent entry point — valo-spatial

`src/` contains scene and GLB contracts; `index.html` hosts the illustrative local demo. Read [README.md](README.md) for project scope.

## Verify locally

Use Node.js 20+ from a clean checkout. Run only the fixture commands below; report the exact revision, results and any skips. For optional browser inspection, use `npm start` with synthetic content and follow the loopback URL in README.

```sh
npm test
```

## Boundaries

Use the synthetic scene demo on loopback only. GLB structural checks do not establish safe rendering, real measurements, or cost savings; the browser scene is schematic and not a reconstruction.
