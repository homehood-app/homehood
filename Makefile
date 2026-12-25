# Every command runs inside the containers from compose.yaml, so the only tools you
# need on your machine are Docker and make.

API := docker compose run --rm --no-deps api
# Starts the database first, if it is not running.
MIGRATE := docker compose run --rm migrate
DB_UP := docker compose up --detach --wait db
WEB := docker compose run --rm --no-deps web
# Run a pnpm script of the web app, installing its dependencies first.
web = $(WEB) sh -c 'pnpm install --frozen-lockfile --reporter=silent && pnpm --filter web $(1)'

.DEFAULT_GOAL := help
.PHONY: help up logs down build check lint format typecheck test api-types messages migrate makemigrations downgrade db-shell

# The description of a new migration, and how far `make downgrade` goes back.
m ?=
rev ?= -1
# The service `make logs` follows. Empty means all of them.
s ?=

help: ## Show this list
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  make %-14s %s\n", $$1, $$2}'

up: ## Start the development environment in the background, with hot reload
	@# --wait makes it fail when a service stops as soon as it starts.
	docker compose up --build --detach --wait

logs: ## Follow the logs of every service, or of one (s=api)
	docker compose logs --follow $(s)

down: ## Stop everything
	docker compose down

build: ## Rebuild the development images
	docker compose build

check: lint typecheck test ## Run every check CI runs

lint: ## Lint, and check formatting and the API's translations
	$(API) sh -c 'uv run ruff check && uv run ruff format --check && uv run python -m scripts.messages --check'
	$(call web,lint) && $(call web,format:check)

format: ## Fix formatting and the lint issues that can be fixed automatically
	$(API) sh -c 'uv run ruff check --fix && uv run ruff format'
	$(call web,format)

typecheck: ## Check types
	$(API) uv run ty check
	$(call web,typecheck)

test: ## Run the tests, the API's against its own test database
	$(DB_UP)
	$(API) uv run pytest
	$(call web,test)

api-types: ## Export the API's OpenAPI document and regenerate the web app's API types
	$(API) uv run python -m scripts.export_openapi
	$(call web,generate:api)

messages: ## Collect the API's texts and update their translations in api/src/locales/
	$(API) uv run python -m scripts.messages

migrate: ## Apply the pending database migrations
	$(MIGRATE)

makemigrations: ## Write a migration from the changes to the entities (m="create tasks")
	@test -n "$(m)" || { echo 'Usage: make makemigrations m="what changes"'; exit 1; }
	$(MIGRATE) uv run alembic revision --autogenerate -m "$(m)"

downgrade: ## Undo the last migration, or go back to one (rev=<revision>)
	$(MIGRATE) uv run alembic downgrade $(rev)

db-shell: ## Open psql on the development database
	$(DB_UP)
	docker compose exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'
