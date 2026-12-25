#!/bin/sh
set -e
script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
node "$script_dir/validate-production-env.mjs"
exec "$@"
