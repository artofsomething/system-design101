# Learning Hub: all courses in one nginx container for Google Cloud Run.
#
#   /                        index.html (landing page)
#   /system-design/          system-design/
#   /mobile-system-design/   mobile-system-design/
#   /rust/                   rust/
#
# Cloud Run sets $PORT; the nginx image renders the template with it at startup.
FROM nginx:1.27-alpine

RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template

# Only what visitors need (see .dockerignore for what is left out).
COPY index.html /usr/share/nginx/html/
COPY system-design/index.html /usr/share/nginx/html/system-design/
COPY system-design/assets/ /usr/share/nginx/html/system-design/assets/
COPY system-design/lessons/ /usr/share/nginx/html/system-design/lessons/
COPY mobile-system-design/index.html /usr/share/nginx/html/mobile-system-design/
COPY mobile-system-design/assets/ /usr/share/nginx/html/mobile-system-design/assets/
COPY mobile-system-design/lessons/ /usr/share/nginx/html/mobile-system-design/lessons/
COPY rust/index.html /usr/share/nginx/html/rust/
COPY rust/assets/ /usr/share/nginx/html/rust/assets/
COPY rust/lessons/ /usr/share/nginx/html/rust/lessons/

# Default for local `docker run`; Cloud Run overrides it.
ENV PORT=8080
EXPOSE 8080
