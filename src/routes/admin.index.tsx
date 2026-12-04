                        db,
                        r.id,
                        !r.approved,
                      );

                      toast.success(
                        r.approved
                          ? "Review hidden"
                          : "Review approved",
                      );

                    } catch {

                      toast.error(
                        "Failed to update review",
                      );

                    }

                  }}
                >

                  {r.approved ? (
                    <>
                      <XCircle className="size-4" />
                      Unapprove
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" />
                      Approve
                    </>
                  )}

                </Button>


                <AlertDialog>

                  <AlertDialogTrigger asChild>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                    >
                      <Trash2 className="size-4" />
                      Delete
                    </Button>

                  </AlertDialogTrigger>


                  <AlertDialogContent>

                    <AlertDialogHeader>

                      <AlertDialogTitle>
                        Delete this review?
                      </AlertDialogTitle>

                      <AlertDialogDescription>
                        This will permanently
                        remove the review from{" "}
                        {r.customerName}.
                      </AlertDialogDescription>

                    </AlertDialogHeader>


                    <AlertDialogFooter>

                      <AlertDialogCancel>
                        Cancel
                      </AlertDialogCancel>


                      <AlertDialogAction
                        onClick={async () => {

                          if (!db) return;

                          try {

                            await deleteReview(
                              db,
                              r.id,
                            );

                            toast.success(
                              "Review deleted",
                            );

                          } catch {

                            toast.error(
                              "Failed to delete review",
                            );

                          }

                        }}
                      >
                        Delete
                      </AlertDialogAction>

                    </AlertDialogFooter>

                  </AlertDialogContent>

                </AlertDialog>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}
