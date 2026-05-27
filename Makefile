.PHONY: install dev health demo demo-action status clean

install:
	npm install

dev:
	npm run dev

health:
	curl -s http://localhost:8080/healthz | jq

demo:
	curl -s -X POST http://localhost:8080/api/review \
	  -H "Content-Type: application/json" \
	  -d '{}' | jq '{project, decision, riskScore}'

demo-action:
	curl -s -X POST http://localhost:8080/api/review \
	  -H "Content-Type: application/json" \
	  -d '{"takeAction": true}' | jq '{actionsTaken, decision, riskScore}'

status:
	git status --short

clean:
	rm -rf node_modules
