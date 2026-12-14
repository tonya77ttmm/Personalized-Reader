import asyncio

from ..queues.gaze_queue import gaze_log_queue
from ..repositories.logging.event_logging import save_eyegaze_to_db


async def gaze_db_writer():
    while True:
        session_id, gaze_point = await gaze_log_queue.get()

        try:
            await asyncio.to_thread(
                save_eyegaze_to_db,
                session_id,
                gaze_point
            )

        except Exception as e:
            print(f"Database error: {e}")

        finally:
            gaze_log_queue.task_done()