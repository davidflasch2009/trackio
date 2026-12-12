{ lib, stdenv, nodejs_24, pnpm_12, fetchPnpmDeps, pnpmConfigHook, url }:
stdenv.mkDerivation (finalAttrs: {
  pname = "trackio";
  version = "0";
  src = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.unions [
      ../package.json
      ../pnpm-lock.yaml
      ../pnpm-workspace.yaml
      ../patches
      ../tsconfig.base.json
      ../apps/server
      ../apps/web
      ../packages/core
    ];
  };
  pnpmWorkspaces = [ "@trackio/server..." "@trackio/web..." ];
  pnpmDeps = fetchPnpmDeps {
    inherit (finalAttrs) pname version src pnpmWorkspaces;
    pnpm = pnpm_12;
    fetcherVersion = 5;
    hash = "sha256-yJiiA6eboMTNGG3cnCXy5nWuUSmSpm77Oj6qzEtZ9gY=";
  };
  nativeBuildInputs = [ nodejs_24 pnpm_12 pnpmConfigHook ];
  VITE_SERVER_URL = url;
  buildPhase = "pnpm --filter @trackio/web build";
  installPhase = "cp -r . $out";
})
