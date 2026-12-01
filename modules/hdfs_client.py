"""
HDFS Client Module for Energy and Power Grid Big Data System.
Supports real Hadoop cluster interaction via HDFS CLI when installed,
and a clearly labeled Local HDFS Simulation when Hadoop is unavailable.
"""

import os
import shutil
import subprocess
import json
import time
from datetime import datetime
from typing import Dict, Any, List, Tuple
import pandas as pd


# Directory where simulated HDFS stores its files and metadata
SIMULATED_HDFS_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "hdfs_storage"))
METADATA_FILE = os.path.join(SIMULATED_HDFS_ROOT, ".hdfs_namenode_metadata.json")


class HDFSManager:
    def __init__(self):
        self.is_live, self.version_info = self._detect_hadoop()
        self.mode = "LIVE_HADOOP" if self.is_live else "LOCAL_SIMULATION"
        if not self.is_live:
            self._init_simulated_hdfs()

    def _detect_hadoop(self) -> Tuple[bool, str]:
        """Check if hadoop or hdfs command is accessible in PATH."""
        try:
            res = subprocess.run(
                ["hadoop", "version"],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=4
            )
            if res.returncode == 0:
                first_line = res.stdout.strip().split("\n")[0]
                return True, first_line
        except Exception:
            pass

        try:
            res = subprocess.run(
                ["hdfs", "version"],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=4
            )
            if res.returncode == 0:
                first_line = res.stdout.strip().split("\n")[0]
                return True, first_line
        except Exception:
            pass

        return False, "Hadoop/HDFS binary not found in system PATH. Operating in Local Simulation Mode."

    def _init_simulated_hdfs(self):
        """Initialize directory layout and metadata store for simulated HDFS."""
        os.makedirs(SIMULATED_HDFS_ROOT, exist_ok=True)
        if not os.path.exists(METADATA_FILE):
            default_meta = {
                "cluster_id": "SIM-BDT-HDFS-GRID-2026",
                "namenode": "hdfs://namenode01.grid.local:9000",
                "default_block_size_mb": 64,
                "default_replication": 3,
                "datanodes": [
                    {"id": "DN-01", "rack": "/rack-alpha", "status": "ONLINE", "capacity_gb": 500, "used_mb": 120},
                    {"id": "DN-02", "rack": "/rack-alpha", "status": "ONLINE", "capacity_gb": 500, "used_mb": 115},
                    {"id": "DN-03", "rack": "/rack-beta",  "status": "ONLINE", "capacity_gb": 500, "used_mb": 118},
                ],
                "files": {}
            }
            with open(METADATA_FILE, "w", encoding="utf-8") as f:
                json.dump(default_meta, f, indent=2)

    def _load_meta(self) -> Dict[str, Any]:
        if os.path.exists(METADATA_FILE):
            try:
                with open(METADATA_FILE, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {"files": {}, "datanodes": []}

    def _save_meta(self, meta: Dict[str, Any]):
        with open(METADATA_FILE, "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2)

    def upload_file(self, local_source_path: str, hdfs_target_name: str, replication: int = 3) -> Dict[str, Any]:
        """
        Uploads a file to HDFS (or simulated HDFS).
        """
        if not os.path.exists(local_source_path):
            raise FileNotFoundError(f"Local file '{local_source_path}' does not exist.")

        file_size_bytes = os.path.getsize(local_source_path)
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        if self.is_live:
            # Real HDFS command: hdfs dfs -put -f <local> /user/bdt/energy_data/<name>
            hdfs_dir = "/user/bdt/energy_data"
            subprocess.run(["hdfs", "dfs", "-mkdir", "-p", hdfs_dir], check=False)
            hdfs_path = f"{hdfs_dir}/{hdfs_target_name}"
            cmd = ["hdfs", "dfs", "-put", "-f", local_source_path, hdfs_path]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            if res.returncode != 0:
                raise RuntimeError(f"HDFS put failed: {res.stderr}")
            return {
                "status": "SUCCESS",
                "mode": "LIVE_HADOOP",
                "filename": hdfs_target_name,
                "hdfs_path": hdfs_path,
                "size_bytes": file_size_bytes,
                "replication": replication,
                "timestamp": timestamp,
                "message": f"Successfully uploaded {hdfs_target_name} to live HDFS at {hdfs_path}"
            }
        else:
            # Local HDFS Simulation
            dest_file = os.path.join(SIMULATED_HDFS_ROOT, hdfs_target_name)
            shutil.copy2(local_source_path, dest_file)

            # Generate block simulation
            block_size_mb = 64
            blocks_count = max(1, (file_size_bytes // (64 * 1024 * 1024)) + 1)
            blocks = []
            for b in range(1, blocks_count + 1):
                blocks.append({
                    "block_id": f"blk_1092837482_{b:04d}",
                    "size_bytes": file_size_bytes // blocks_count,
                    "replicas": ["DN-01", "DN-02", "DN-03"][:replication]
                })

            meta = self._load_meta()
            hdfs_uri = f"/user/bdt/energy_data/{hdfs_target_name}"
            meta["files"][hdfs_target_name] = {
                "hdfs_uri": hdfs_uri,
                "local_simulated_path": dest_file,
                "size_bytes": file_size_bytes,
                "size_kb": round(file_size_bytes / 1024, 2),
                "replication": replication,
                "blocks": blocks,
                "owner": "hadoop:bdt_group",
                "permissions": "rw-r--r-- (644)",
                "uploaded_at": timestamp
            }
            self._save_meta(meta)

            return {
                "status": "SUCCESS",
                "mode": "LOCAL_SIMULATION",
                "filename": hdfs_target_name,
                "hdfs_path": hdfs_uri,
                "simulated_disk_path": dest_file,
                "size_bytes": file_size_bytes,
                "replication": replication,
                "blocks_count": blocks_count,
                "timestamp": timestamp,
                "message": f"[SIMULATION] Stored in Simulated HDFS namespace at {hdfs_uri}"
            }

    def list_files(self) -> List[Dict[str, Any]]:
        """Lists files currently residing in HDFS."""
        if self.is_live:
            cmd = ["hdfs", "dfs", "-ls", "/user/bdt/energy_data"]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            files = []
            if res.returncode == 0:
                for line in res.stdout.strip().split("\n"):
                    parts = line.split()
                    if len(parts) >= 8 and not line.startswith("Found"):
                        files.append({
                            "permissions": parts[0],
                            "replication": int(parts[1]),
                            "owner": f"{parts[2]}:{parts[3]}",
                            "size_bytes": int(parts[4]),
                            "size_kb": round(int(parts[4]) / 1024, 2),
                            "uploaded_at": f"{parts[5]} {parts[6]}",
                            "hdfs_uri": parts[7],
                            "filename": os.path.basename(parts[7]),
                            "mode": "LIVE_HADOOP"
                        })
            return files
        else:
            meta = self._load_meta()
            file_list = []
            for fname, details in meta.get("files", {}).items():
                # Verify file still exists on disk
                if os.path.exists(details.get("local_simulated_path", "")):
                    entry = dict(details)
                    entry["filename"] = fname
                    entry["mode"] = "LOCAL_SIMULATION"
                    file_list.append(entry)
            return file_list

    def retrieve_file(self, filename: str) -> pd.DataFrame:
        """Retrieves and reads a dataset from HDFS."""
        if self.is_live:
            local_tmp = os.path.abspath(f"temp_{int(time.time())}_{filename}")
            hdfs_uri = f"/user/bdt/energy_data/{filename}"
            cmd = ["hdfs", "dfs", "-get", "-f", hdfs_uri, local_tmp]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            if res.returncode != 0:
                raise RuntimeError(f"HDFS retrieval failed: {res.stderr}")
            df = pd.read_csv(local_tmp)
            if os.path.exists(local_tmp):
                os.remove(local_tmp)
            return df
        else:
            meta = self._load_meta()
            file_info = meta.get("files", {}).get(filename)
            if not file_info:
                # check directly in directory
                path = os.path.join(SIMULATED_HDFS_ROOT, filename)
                if os.path.exists(path):
                    return pd.read_csv(path)
                raise FileNotFoundError(f"File '{filename}' not found in Simulated HDFS.")
            path = file_info["local_simulated_path"]
            if not os.path.exists(path):
                raise FileNotFoundError(f"Physical file missing for simulated HDFS entry: {path}")
            return pd.read_csv(path)

    def delete_file(self, filename: str) -> bool:
        """Deletes a file from HDFS."""
        if self.is_live:
            cmd = ["hdfs", "dfs", "-rm", "-r", f"/user/bdt/energy_data/{filename}"]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            return res.returncode == 0
        else:
            meta = self._load_meta()
            if filename in meta.get("files", {}):
                path = meta["files"][filename].get("local_simulated_path")
                if path and os.path.exists(path):
                    os.remove(path)
                del meta["files"][filename]
                self._save_meta(meta)
                return True
            return False

    def get_cluster_status(self) -> Dict[str, Any]:
        """Provides cluster status, NameNode, and DataNode info."""
        if self.is_live:
            return {
                "mode": "LIVE_HADOOP",
                "label": "Live Apache Hadoop Cluster Active",
                "version": self.version_info,
                "namenode_uri": "hdfs://namenode:9000",
                "status": "HEALTHY",
                "storage_backend": "Hadoop Distributed File System (HDFS)",
                "active_datanodes": 3
            }
        else:
            meta = self._load_meta()
            total_files = len(meta.get("files", {}))
            total_bytes = sum(f.get("size_bytes", 0) for f in meta.get("files", {}).values())
            return {
                "mode": "LOCAL_SIMULATION",
                "label": "Local HDFS Simulation Engine Active (Hadoop CLI not detected in system PATH)",
                "version": "Apache Hadoop 3.3.6 Architecture Simulation",
                "namenode_uri": meta.get("namenode", "hdfs://namenode01.grid.local:9000"),
                "status": "ONLINE (STANDALONE SIMULATION)",
                "storage_backend": "Simulated Distributed File System",
                "root_directory": SIMULATED_HDFS_ROOT,
                "total_files": total_files,
                "total_storage_used_kb": round(total_bytes / 1024, 2),
                "datanodes": meta.get("datanodes", [])
            }
