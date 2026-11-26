# System Design 101 — static site served by nginx on Google Cloud Run.
#
# Cloud Run tells the container which port to listen on via $PORT (8080 by
# default). The official nginx image renders /etc/nginx/templates/*.template
# with envsubst at startup, so the config picks up $PORT automatically.
FROM nginx:1.27-alpine

# Replace the default site with ours.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template

# Only the course files: no Dockerfile, README, .claude, etc. (see .dockerignore).
COPY index.html /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
COPY lessons/ /usr/share/nginx/html/lessons/

# Default for local `docker run`; Cloud Run overrides it.
ENV PORT=8080
EXPOSE 8080
