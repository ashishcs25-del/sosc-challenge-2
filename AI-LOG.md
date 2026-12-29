1. Which tool and which model did you use? Add the Hugging Face link of the model.


I used the opencode desktop and the model was DeepSeek V4.1 Flash 1214.Link:https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214


2. Which prompt helped you the most, and why? Paste the prompt.


"Now i want to make the website more useful .The main goal is to help someone understand what the different folders and files in a repo are actually for ,so 1.When a repo is loaded ,show a simple overview explaining what the project is about and how it is organized .Use the repo description,README and file structure wherever possible 2.Add simple explanations for the folders based on their names and the files they contain ,do the same for individual files ,using their names and extensions and locations in the project.Few things to remember i.Dont make up explanations when there isnt enough info .Be clear when something is only a educated guess.ii.Use rule based logic for now ,I dont need external AI API rn.iii.keep the existing functionality working.Dont unnecessarily rewrite parts that are already done .Then at the end add tests for these new explanation features and run the exisiting checks."
The above prompt was the most useful ,in that prompt i defined the solution i needed and the constraints too.This provided enough info to get the website working how i wanted .


3. When was the AI wrong? How did you find out, and what did you do?


I wouldnt say wrong but the ai didnt put some easy accessibility feature and due to that the website was a little janky ,I found that while inspecting the website it was not working properly and i fixed it by giving it proper correction prompt.


4. Which important decision did you make yourself, and why?


The important decision i made myself is i had planned on adding more features to it but i got some errors and also had run out of tokens so i abandoned those ,to make sure the website was in proper working condition.I did that because i didnt want to overcomplicate the solution and then end up with nothing
