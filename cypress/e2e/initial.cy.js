describe('Verifies the initial page display', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/tasks').as("todoRequest")
    cy.intercept("POST", "/api/tasks").as("todoAdd")
    cy.intercept("PATCH", "/api/tasks/*").as("todoModify")

    cy.visit('http://localhost:5173/')
  })

  it('Check the correct initial loading of the website', () => {
    cy.contains("TaskBoard")
    cy.wait("@todoRequest").then((inter) => {
      expect(inter.state).to.not.equal("Errored")
    })
    cy.get(".task-list .task").should("have.length.above", 1)
  })

  describe("Checks we can interact with the app",() => {
    it("Checks we can add a todo", () => {
      const taskName = "Préparer le module Cypress"
      cy.get(".task-list .task").then(($taskBefore) => {
        const beforeLength = $taskBefore.length
        cy.get("#task-title").type(taskName)
        cy.get(".task-form").submit()
        cy.wait("@todoAdd").then((intercept) => {
          const body = intercept.request.body
          expect(body).to.be.an("object")
          expect(body).to.have.property("title").and.to.be.a("string").and.to.equal(taskName)
          expect(intercept.state).to.not.equal("Errored")
          expect(intercept.response.statusCode).to.be.within(200,299)
        })

        cy.get(".task-list .task").should("have.length", beforeLength + 1)
        cy.get(".task-list .task").last().should("contain.text", taskName)
      })
    })

    it("Checks we can toggle the state", () => {
      cy.get(".task-list .task").first().as("firstTask").then(($firstTask) => {
        const wasDone = $firstTask.find("[data-cy='task-toggle']").attr("aria-checked") === "true"
        cy.get("@firstTask").find("[data-cy='task-toggle']").click()

        cy.wait("@todoModify").then((intercept) => {
          const body = intercept.request.body
          console.log(intercept)

          expect(body).to.be.an("object")
          expect(body).to.have.property("done").and.to.be.a("boolean").and.to.equal(!wasDone)
          expect(intercept.response.statusCode).to.be.within(200,299)
        })
      })
    })
  })



  describe("Filters should works", () => {
    it("Active filter works", () => {
      cy.get("[data-cy='filter-active']").click()
      cy.get(".task-list .task [data-cy='task-toggle'][aria-checked='true']").should("not.exist")
    })
    it("Done filter works", () => {
      cy.get("[data-cy='filter-done']").click()
      cy.get(".task-list .task [data-cy='task-toggle'][aria-checked='false']").should("not.exist")
    })
    it("All filter works", () => {
      cy.get(".task-list .task").then(($tasks) => {
        cy.get("[data-cy='filter-done']").click()
        cy.get("[data-cy='filter-all']").click()
        cy.get(".task-list .task").should("have.length", $tasks.length)
      });

    })
  })


})

describe("Error handling", () => {
  beforeEach(() => {
    cy.visit('http://localhost:5173/')

    cy.intercept('GET', '/api/tasks', (req) => {
      return req.reply({statusCode: 500})
    }).as("todoRequest")
  })

  it("Should show an error and have no items", () => {
    cy.wait("@todoRequest")
    cy.get("[data-cy='error-message']").should("exist")
    cy.get(".task-list").should("not.exist")
  })
})