### Check current remote of GIT
git remote -v

### Commit changes
git add .
git commit -m "message here"

### Push code to Bitbucket
git push -u origin main
git push


### After docker-compose build finishes, we can test if the package is installed in the container:
docker-compose run ai-lab python -c "import streamlit; import openai; import dotenv; print(' All packages installed')"

### show all containers, including the ones that have exited or are restarting
docker ps -a





### TypeError: 'ChatCompletion' object is not subscriptable
This means response is not a dictionary, but an object.

###  DB posstgresaql 
ctr+shift+p
type    SQLTools: Manage Connections
