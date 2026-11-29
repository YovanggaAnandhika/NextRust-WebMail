# Stage 1: Build Rust gRPC & Mail Server
FROM yovanggaanandhika/rust:latest AS builder
WORKDIR /home/app

# Cache dependency compilation separately from application source & proto changes.
COPY Cargo.toml Cargo.lock* ./
RUN mkdir -p src && printf 'fn main() {}\n' > src/main.rs && printf 'fn main() {}\n' > build.rs && cargo build --release

COPY . .
RUN touch build.rs src/main.rs && cargo build --release

# Stage 2: Runtime Image
FROM alpine:3.21 AS runtime
WORKDIR /home/app

RUN apk add --no-cache ca-certificates libgcc openssl tzdata

COPY --from=builder /home/app/target/release/dkamail-backend /home/app/dkamail-backend

EXPOSE 50051 25 465 587 143 993

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["nc", "-z", "127.0.0.1", "50051"]

CMD ["/home/app/dkamail-backend", "serve"]
