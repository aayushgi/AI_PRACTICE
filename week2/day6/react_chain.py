import os 
from pathlib import Path
from pyexpat.errors import messages
from time import sleep
from dotenv import load_dotenv
from groq import Groq
import re
load_dotenv()
my_api_key=os.getenv("GROQ_API_KEY")
if not my_api_key:
    raise ValueError("API key not found")
client=Groq(api_key=my_api_key)
model = "openai/gpt-oss-120b"


# tool
def get_product_price(product):
    if product=="iphone 17":
        return 50000
    elif product=="iphone 15":
        return 40000
    else:
        return 0
    
def calculator(expression):
    try:
        return eval(expression)
    except:
        return "cla error"
    
tools={
    "get_product_price":get_product_price,
    "calculator":calculator,
}
system_prompt=system_prompt = """
You are a shopping assistant that uses tools to answer questions.

Available tools:
1. get_product_price(product)
2. calculator(expression)

RULES:
1. Use tools whenever external calculation or product information is required.
2. Call only ONE tool at a time.
3. Never invent tool results.
4. Wait for the Observation before taking the next action.
5. After receiving all required observations, provide the final answer.
6. You MUST call get_product_price before answering
any question about product prices.

7. You MUST use calculator to calculate the remaining balance.

8. Never answer that you do not have pricing access,
because get_product_price is available.
IMPORTANT OUTPUT FORMAT:

When calling a tool, output ONLY:
Action: get_product_price("iphone 17")

OR:
Action: calculator("5000-50000")

Do not write Thought before or after an Action.
Do not explain anything when calling a tool.

After receiving observations, either call another tool
or respond using:

Final Answer: your answer
"""
def run_agent(question):
    messages=[{"role":"system","content":system_prompt}
              ,
              {"role":"user","content":question}
              ]
    for step in range(5):
        print("\n------------------")
        print("STEP", step + 1)
        print("------------------")
        
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0
)
        answer = response.choices[0].message.content

        print(answer)

        # Agent has finished
        if "Final Answer:" in answer:
            break


        # Find the Action
        match = re.search(
            r"Action:\s*(\w+)\((.*?)\)",
            answer
        )


        if match:

            tool_name = match.group(1)

            tool_input = match.group(2)

            tool_input = tool_input.strip()

            tool_input = tool_input.strip('"')


            # Run the tool
            if tool_name in tools:

                tool = tools[tool_name]

                observation = tool(tool_input)

            else:

                observation = "Tool not found"


            print(
                "Observation:",
                observation
            )


            # Add LLM response to memory
            messages.append({
                "role": "assistant",
                "content": answer
            })


            # Give tool result back to LLM
            messages.append({
                "role": "user",
                "content":
                    "Observation: "
                    + str(observation)
            })
            sleep(5)



prompt = """
I have 5000 rupees.

First, call get_product_price("iphone 17")
to find its price.

Then call calculator to calculate:
5000 minus the product price.

Finally, tell me how much money I have left.
"""
run_agent(prompt)