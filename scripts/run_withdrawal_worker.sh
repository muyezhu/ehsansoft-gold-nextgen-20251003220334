#!/bin/bash

# Run the withdrawal worker
cd $(dirname $0)/..
source .venv/bin/activate
python -m apps.api.app.worker.withdrawal_consumer 