

## Folders and files
- folder invoices includes the invoices documents pdf, png ....
- folder json_output includes the extracted data in json format. the name of json file = the name of invoice in invoices folder
- db_config.py database configuration
- embeddings_db.ipynb : Embedding process for database
- invoice_checks.py: All functions related to base check
- invoice_parser_prompt.txt : Prompt to guid the model to extract data in json format
- notebook_cood.ipynb: code file
ocr_utiles.py: All functions related to OCR and invoice data preprocessing

- Prompt_llm_check.py : Prompt of llm-based check (second check)


### How to run the code 

# Run the first cell to install the libraries



# When you run the code you will have an input field to ask you the name of expense document.
        You just should write the name as xx.pdf or yy.png and press enter.
		
Again: The extracted data will be saved in folder called json_output.
The name of the json file will be the same name of the invoice file: xx.json or yy.json

# If you do not want to extract data again and again, you can run 'open json data' cell directly after you gave the name of .json file inside the cell.
And you can try other json files from json_output folder.

If you want to extract data ( you want to start from A to Z) you should comment the cell  'open json data'. So you will not check the same file again and again.


# gpt4o and nano
- In the first cell you will find: model_name = model_deployments["gpt-4o"]
- This mean we use gpt-4o. IF you want to change it then:  model_name = model_deployments["gpt-4.1-nano"]

BUT BUT : You should go to ai-lab/.env file and comment/deactivate the model configuration/connection which you do not use right now. Then you will not get errors or conflicts.

- You can use these both models for both, extracting and checking

# Mistral configuration is directly in the cell which called Mistral in code file. You do not need to change anything. It used only for check right now.


## Folders and files
- folder invoices includes the invoices documents pdf, png ....
- folder json_output includes the extracted data in json format. the name of json file = the name of invoice in invoices folder
- db_config.py database configuration
- embeddings_db.ipynb : Embedding process for database
- invoice_checks.py: All functions related to base check
- invoice_parser_prompt.txt : Prompt to guid the model to extract data in json format
- notebook_cood.ipynb: code file
ocr_utiles.py: All functions related to OCR and invoice data preprocessing

- Prompt_llm_check.py : Prompt of llm-based check (second check)


### How to run the code 

# Run the first cell to install the libraries



# When you run the code you will have an input field to ask you the name of expense document.
        You just should write the name as xx.pdf or yy.png and press enter.
		
Again: The extracted data will be saved in folder called json_output.
The name of the json file will be the same name of the invoice file: xx.json or yy.json

# If you do not want to extract data again and again, you can run 'open json data' cell directly after you gave the name of .json file inside the cell.
And you can try other json files from json_output folder.

If you want to extract data ( you want to start from A to Z) you should comment the cell  'open json data'. So you will not check the same file again and again.


# gpt4o and nano
- In the first cell you will find: model_name = model_deployments["gpt-4o"]
- This mean we use gpt-4o. IF you want to change it then:  model_name = model_deployments["gpt-4.1-nano"]

BUT BUT : You should go to ai-lab/.env file and comment/deactivate the model configuration/connection which you do not use right now. Then you will not get errors or conflicts.

- You can use these both models for both, extracting and checking

# Mistral configuration is directly in the cell which called Mistral in code file. You do not need to change anything. It used only for check right now.

Mistral connection in .env file remain without comment.