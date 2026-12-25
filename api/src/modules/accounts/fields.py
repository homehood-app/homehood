"""What the fields of an account accept, wherever a request has them."""

from typing import Annotated

from pydantic import AfterValidator, EmailStr, Field, SecretStr, StringConstraints

NAME_MAX_LENGTH = 100
# The longest address that email itself allows.
EMAIL_MAX_LENGTH = 254
PASSWORD_MIN_LENGTH = 8
# Far beyond any real password: it only keeps somebody from sending megabytes to hash.
PASSWORD_MAX_LENGTH = 256

# One line of text: a name goes to lists, notifications and emails.
Name = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=NAME_MAX_LENGTH,
        pattern=r"^[^\x00-\x1f\x7f]*$",
    ),
]
# Capital letters make no difference in an address, so it is always kept in lower case.
Email = Annotated[EmailStr, AfterValidator(str.lower), Field(max_length=EMAIL_MAX_LENGTH)]
NewPassword = Annotated[
    SecretStr, Field(min_length=PASSWORD_MIN_LENGTH, max_length=PASSWORD_MAX_LENGTH)
]
# One that has to match. Its length is not checked against the rules: a short one is just wrong.
Password = Annotated[SecretStr, Field(max_length=PASSWORD_MAX_LENGTH)]
