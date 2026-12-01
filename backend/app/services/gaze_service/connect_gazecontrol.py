import socket
import xml.etree.ElementTree as ET

HOST = "172.22.160.1"
PORT = 4242
SCREEN_WIDTH = 1920
SCREEN_HEIGHT = 1440


def gaze_points():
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
                    x = float(record.attrib["FPOGX"])
                    y = float(record.attrib["FPOGY"])
                except (KeyError, ValueError):
                    continue

                yield {
                    "x": round(x * SCREEN_WIDTH),
                    "y": round(y * SCREEN_HEIGHT),
                }
