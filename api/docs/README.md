# API Docs

How the Homehood API is built. For the repository as a whole, see the [root docs](../../docs/README.md). For what the product does, see the [specs](../../specs/README.md).

- [architecture.md](architecture.md): the folder structure and how a request flows through the code
- [decisions/](decisions/): why the API is built this way

## Decisions

- [0001. Use FastAPI with uv, ruff, ty and pytest](decisions/0001-use-fastapi-with-uv-ruff-ty-and-pytest.md)
- [0002. Organize the code in core, modules and integrations](decisions/0002-organize-the-code-in-core-modules-and-integrations.md) (superseded by 0007)
- [0003. Use Postgres with SQLModel and Alembic](decisions/0003-use-postgres-with-sqlmodel-and-alembic.md)
- [0004. Send email over SMTP](decisions/0004-send-email-over-smtp.md)
- [0005. Sign in with access tokens and sessions](decisions/0005-sign-in-with-access-tokens-and-sessions.md)
- [0006. Limit attempts in Postgres](decisions/0006-limit-attempts-in-postgres.md)
- [0007. Organize the modules by subject](decisions/0007-organize-the-modules-by-subject.md)
- [0008. Translate messages in the API, with gettext](decisions/0008-translate-messages-in-the-api-with-gettext.md)
- [0009. Enforce PINs in the API](decisions/0009-enforce-pins-in-the-api.md)
