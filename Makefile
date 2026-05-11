.PHONY: up down clean logs ps train monitor test

up:
	docker compose up -d

down:
	docker compose down

clean:
	docker compose down -v

ps:
	docker compose ps

logs:
	docker compose logs -f $(filter-out $@,$(MAKECMDGOALS))

train:
	docker compose exec airflow-worker python -m pipelines.train

monitor:
	docker compose exec airflow-worker python -m pipelines.monitor

test:
	docker compose exec api pytest /app/tests

%:
	@:
