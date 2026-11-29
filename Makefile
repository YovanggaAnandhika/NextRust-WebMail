.PHONY: dev check check-backend check-frontend build push deploy

DOCKER_USER ?= yovanggaanandhika
BACKEND_IMAGE := $(DOCKER_USER)/dka-product-dkamail:core
FRONTEND_IMAGE := $(DOCKER_USER)/dka-product-dkamail:ui
PLATFORMS := linux/amd64,linux/arm64

dev:
	docker compose up -d

check: check-backend check-frontend

check-backend:
	cd backend && cargo check && cargo clippy --all-targets -- -D warnings

check-frontend:
	cd frontend && bun tsc --noEmit && bun run lint

build:
	DOCKER_BUILDKIT=1 docker build -t $(BACKEND_IMAGE) ./backend
	DOCKER_BUILDKIT=1 docker build -t $(FRONTEND_IMAGE) -f ./frontend/Dockerfile .

push:
	docker buildx build --platform $(PLATFORMS) -t $(BACKEND_IMAGE) --push ./backend
	docker buildx build --platform $(PLATFORMS) -t $(FRONTEND_IMAGE) -f ./frontend/Dockerfile --push .

deploy:
	docker compose -f compose.production.yml up -d
