from locust import HttpUser, task, between


class APIUser(HttpUser):
    wait_time = between(0.1, 0.5)

    @task
    def predict(self):
        self.client.post("/predict/hmeq-credit-scoring", json={
            "features": {
                "LOAN": -0.5, "MORTDUE": -0.3, "VALUE": -0.2,
                "YOJ": 0.1, "DEROG": 0.0, "DELINQ": 0.0,
                "CLAGE": 0.5, "NINQ": 0.0, "CLNO": 0.2, "DEBTINC": 0.3,
                "REASON_HomeImp": False, "JOB_Office": False,
                "JOB_Other": False, "JOB_ProfExe": False,
                "JOB_Sales": False, "JOB_Self": False,
            }
        })
