FROM rust:1.86-alpine AS builder
WORKDIR /home/app
RUN apk add --no-cache musl-dev protobuf-dev pkgconfig openssl-dev
COPY Cargo.toml Cargo.lock* build.rs ./
COPY proto ./proto
COPY migrations ./migrations
COPY src ./src
RUN cargo build --release

FROM alpine:3.21
WORKDIR /home/app
RUN apk add --no-cache ca-certificates tzdata
COPY --from=builder /home/app/target/release/dkamail-backend /usr/local/bin/dkamail-backend
COPY --from=builder /home/app/proto ./proto
EXPOSE 50051 25 465 587 143 993
CMD ["dkamail-backend", "serve"]
