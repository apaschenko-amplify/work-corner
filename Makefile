.PHONY: run dev test typecheck check doctor open install uninstall logs

LABEL := work-corner
PLIST := $(HOME)/Library/LaunchAgents/$(LABEL).plist
LOG := $(HOME)/Library/Logs/work-corner.log
PORT = $(shell node -e "import('./src/server/config-store.ts').then(async (m) => console.log((await m.loadConfig()).config.port))")

run:
	node src/server/main.ts

dev:
	node --watch src/server/main.ts

test:
	node --test 'test/**/*.test.ts'

typecheck:
	npx tsc --noEmit

check: typecheck test

doctor:
	node src/doctor.ts

open:
	open http://localhost:$(PORT)

# Installs a launchd agent that starts the server at login and restarts it if it exits. The agent
# gets this shell's PATH, so it finds the same node, gh and claude.

install:
	mkdir -p $(dir $(PLIST)) $(dir $(LOG))
	sed -e 's|@NODE@|$(shell command -v node)|' -e 's|@REPO@|$(CURDIR)|g' \
		-e 's|@PATH@|$(PATH)|' -e 's|@LOG@|$(LOG)|g' launchd/work-corner.plist.template > $(PLIST)
	-launchctl bootout gui/$$(id -u)/$(LABEL) 2>/dev/null
	launchctl bootstrap gui/$$(id -u) $(PLIST)
	@echo "Installed. Work Corner runs at http://localhost:$(PORT)"

uninstall:
	-launchctl bootout gui/$$(id -u)/$(LABEL)
	rm -f $(PLIST)

logs:
	tail -f $(LOG)
