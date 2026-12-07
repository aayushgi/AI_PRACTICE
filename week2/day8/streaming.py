import os
from pathlib import Path
from pyexpat.errors import messages
from dotenv import load_dotenv
from groq import Groq
from time import sleep

load_dotenv()
my_api_key=os.getenv("GROQ_API_KEY")
if not my_api_key:
    raise ValueError("API key not found")

client=Groq(api_key=my_api_key)
model = "openai/gpt-oss-120b"
prompt="""
explain how internet works in simple way"""
messages={
    
    "role": "user",
    "content": prompt
}
# response=client.chat.completions.create(model=model, messages=[messages])
# # print(response)
# answer=response.choices[0].message.content
# print(answer)


stream=client.chat.completions.create(model=model,stream=True, messages=[messages])

for chunk in stream:
    content=chunk.choices[0].delta.content
    if content:
        print(content, end="", flush=True)