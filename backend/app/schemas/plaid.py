from pydantic import BaseModel


class PlaidLinkToken(BaseModel):
    link_token: str
    expiration: str


class PlaidExchangeToken(BaseModel):
    public_token: str

