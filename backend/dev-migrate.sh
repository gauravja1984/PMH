#!/bin/sh
set -eu
cd "$(dirname "$0")"
mvn -B -q -DskipTests package
exec java -jar target/pmh-platform.jar --spring.profiles.active=migrate
