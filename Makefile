.PHONY: run dev test typecheck check doctor install uninstall

run:
	node src/server/main.ts

dev:
	node --watch src/server/main.ts

test:
	node --test 'test/**/*.test.ts'

typecheck:
	npx tsc --noEmit

check: typecheck test
