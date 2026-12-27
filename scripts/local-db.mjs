import { execFileSync } from "node:child_process"

const network = "quinch-theft-auto-67-local"
const binding = "com.docker.network.bridge.host_binding_ipv4"
const docker = (...args) => execFileSync("docker", ["network", ...args], { encoding: "utf8" })

if (!docker("ls", "--format", "{{.Name}}").split("\n").includes(network)) {
  docker("create", "--opt", binding + "=127.0.0.1", network)
}
const [info] = JSON.parse(docker("inspect", network))
if (info.Options[binding] !== "127.0.0.1") throw new Error("Expected a loopback-only Quinch Theft Auto 67 network")

execFileSync("supabase", [
  "start", "--network-id", network,
  "-x", "realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor",
], { stdio: "inherit" })
