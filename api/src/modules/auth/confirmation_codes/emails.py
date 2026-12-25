from src.core.i18n.language import Language
from src.core.i18n.texts import _
from src.integrations.email.client import EmailClient


async def send_confirmation_code(
    client: EmailClient, *, to: str, code: str, minutes: int, language: Language
) -> None:
    subject = _("Your Homehood confirmation code")
    text = _(
        "Your confirmation code is {code}\n\n"
        "Type it in Homehood to confirm this email address. It works once, for {minutes} "
        "minutes.\n\n"
        "If you did not ask for it, ignore this email. Do not give the code to anybody.\n",
        code=code,
        minutes=minutes,
    )
    await client.send(to=to, subject=subject.to(language), text=text.to(language))
