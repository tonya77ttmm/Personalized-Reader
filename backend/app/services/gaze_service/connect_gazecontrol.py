import socket
import xml.etree.ElementTree as ET

HOST = "172.22.160.1"
PORT = 4242
SCREEN_WIDTH = 1920
SCREEN_HEIGHT = 1440
def gaze_points():
    current_fixation = None

    with socket.create_connection((HOST, PORT), timeout=5) as sock:
        print("Connected to Gazepoint!")
        sock.settimeout(None)

        sock.sendall(
            b'<SET ID="ENABLE_SEND_POG_FIX" STATE="1" />\r\n'
        )
        sock.sendall(
            b'<SET ID="ENABLE_SEND_DATA" STATE="1" />\r\n'
        )

        with sock.makefile("r") as stream:
            for line in stream:
                try:
                    record = ET.fromstring(line.strip())
                except ET.ParseError:
                    continue

                if record.tag != "REC":
                    continue

                if record.get("FPOGV") != "1":
                    continue

                try:
                    fixation = {
                        "id": int(record.attrib["FPOGID"]),
                        "x": float(record.attrib["FPOGX"]),
                        "y": float(record.attrib["FPOGY"]),
                        "start": float(record.attrib["FPOGS"]),
                        "duration": float(record.attrib["FPOGD"]),
                    }
                except (KeyError, ValueError):
                    continue

                # First fixation
                if current_fixation is None:
                    current_fixation = fixation
                    continue

                # Same fixation: update with latest data
                if fixation["id"] == current_fixation["id"]:
                    current_fixation = fixation
                    continue

                # New fixation: output the previous fixation
                completed = current_fixation
                current_fixation = fixation

                yield {
                    "fpogx":completed["x"],
                    "fpogy":completed["y"],
                    "x": round(completed["x"] * SCREEN_WIDTH),
                    "y": round(completed["y"] * SCREEN_HEIGHT),
                    "fpogid": completed["id"],
                 
                }

# def gaze_points():
#     with socket.create_connection((HOST, PORT), timeout=5) as sock:
#         print("Connected to Gazepoint!")
#         sock.settimeout(None)

#         sock.sendall(
#             b'<SET ID="ENABLE_SEND_POG_FIX" STATE="1" />\r\n'
#         )
#         sock.sendall(
#             b'<SET ID="ENABLE_SEND_DATA" STATE="1" />\r\n'
#         )

#         with sock.makefile("r") as stream:
#             for line in stream:
#                 try:
#                     record = ET.fromstring(line.strip())
#                 except ET.ParseError:
#                     continue

#                 if record.tag != "REC":
#                     continue

#                 if record.get("FPOGV") != "1":
#                     continue

#                 try:
#                     x = float(record.attrib["FPOGX"])
#                     y = float(record.attrib["FPOGY"])
#                 except (KeyError, ValueError):
#                     continue

#                 yield {
#                     "x": round(x * SCREEN_WIDTH),
#                     "y": round(y * SCREEN_HEIGHT),
#                 }
