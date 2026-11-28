#!/bin/sh
set -eu
cd "$(dirname "$0")"
mvn -B -q -DskipTests package
# Maven verification may repackage target/ while this preview is serving.
# Run an immutable snapshot so lazy class/resource loading cannot read a rewritten JAR.
mkdir -p ../.local
runtime_dir=$(mktemp -d ../.local/pmh-runtime.XXXXXX)
cp target/pmh-platform.jar "$runtime_dir/platform.jar"
java -jar "$runtime_dir/platform.jar" --spring.profiles.active=dev &
child=$!
trap 'kill "$child" 2>/dev/null || true' INT TERM
trap 'rm -rf "$runtime_dir"' EXIT
set +e
wait "$child"
result=$?
set -e
exit "$result"
