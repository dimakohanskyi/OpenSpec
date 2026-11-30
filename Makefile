# Makefile for the OpenSpec fork.
#
# The global `openspec` command is a symlink to this folder.
# It runs the compiled files in `dist/`, not the files in `src/`.
# So: after you change `src/`, you must build before `openspec update` sees the change.
#
# Usage:
#   make build                           # compile src/ -> dist/
#   make update PROJECT=/path/to/project # refresh the skills in one project
#   make all PROJECT=/path/to/project    # build, then refresh the project (most common)

.PHONY: build update all

# Path of the project that gets updated. No default, to prevent a wrong update.
# The project keeps its own copy of the skills (`skillsScope: project`).
# Only `update` with this path changes that copy.
PROJECT ?=

# Build the fork: compile src/ into dist/ (runs `node build.js`).
build:
	pnpm run build

# Run `openspec update` inside the project.
# The global command uses the last build in dist/.
# It rewrites the generated skills and commands in the project.
update:
	@test -n "$(PROJECT)" || { echo "Set PROJECT, for example: make update PROJECT=/path/to/project"; exit 1; }
	cd "$(PROJECT)" && openspec update

# Build first, then update. Make runs the prerequisites in order.
all: build update
