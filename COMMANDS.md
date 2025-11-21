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


## docker run --name pgvector-watchdog -e POSTGRES_PASSWORD=BHFxNu5mMPmIjLoEvNHd -p 5432:5432 -d ankane/pgvector
# docker logs pgvector-demo




#   db pgvector
#docker run --name pgvector-watchdog --network pgvector-net -e POSTGRES_PASSWORD=BHFxNu5mMPmIjLoEvNHd -p 5432:5432 -d ankane/pgvector

##run again
#docker start pgvector-watchdog

#if needed If needed, reconnect AI container to the same network:
#docker network connect pgvector-net watchdog-ai-lab-1

##### number of collection
SELECT DISTINCT collection_id FROM langchain_pg_embedding;

## number of embeddings(rows)
SELECT collection_id, COUNT(*) 
FROM langchain_pg_embedding 
GROUP BY collection_id;