import path from "path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { getGrpcAddress } from "./client";

const PROTO_ROOT =
  process.env.PROTO_DIR ?? path.resolve(process.cwd(), "../backend/proto");

const loaderCache = new Map<string, grpc.GrpcObject>();

export function loadProtoPackage(relativeProtoPath: string): grpc.GrpcObject {
  const cached = loaderCache.get(relativeProtoPath);
  if (cached) {
    return cached;
  }

  // Proto files are provided separately by the runtime image.
  const fullPath = path.join(/*turbopackIgnore: true*/ PROTO_ROOT, relativeProtoPath);
  const packageDefinition = protoLoader.loadSync(fullPath, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
    includeDirs: [PROTO_ROOT],
  });

  const grpcObject = grpc.loadPackageDefinition(packageDefinition);
  loaderCache.set(relativeProtoPath, grpcObject);
  return grpcObject;
}

export function createGrpcClient<T extends grpc.Client>(
  ServiceConstructor: new (
    address: string,
    credentials: grpc.ChannelCredentials,
  ) => T,
): T {
  return new ServiceConstructor(
    getGrpcAddress(),
    grpc.credentials.createInsecure(),
  );
}

export function getDkamailServiceClient<T extends grpc.Client>(
  relativeProtoPath: string,
  namespace: string,
  serviceName: string,
): T {
  const pkg = loadProtoPackage(relativeProtoPath);
  const root = pkg.dkamail as unknown as Record<
    string,
    Record<string, new (addr: string, creds: grpc.ChannelCredentials) => T>
  >;
  return createGrpcClient(root[namespace][serviceName]);
}
